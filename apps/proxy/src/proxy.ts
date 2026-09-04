import { Agent, request as undiciRequest } from 'undici';
import { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';
import type { BodyType, ProxyRequest, ProxyResponse, ResponseHeaders } from '@mowpi/shared';
import { createTimingConnector } from './timing.js';
import { resolvePublicHost } from './security.js';

const MAX_RESPONSE_SIZE = 20 * 1024 * 1024;
export const DEFAULT_TIMEOUT_MS = 30_000;
export const MIN_TIMEOUT_MS = 100;
export const MAX_TIMEOUT_MS = 120_000;

const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

const FORBIDDEN_HEADERS = new Set([
	'host',
	'origin',
	'referer',
	'cookie',
	'content-length',
	'connection',
	'keep-alive',
	'transfer-encoding',
	'upgrade',
	'proxy-authorization',
	'proxy-connection',
	'te',
	'trailer',
	'accept-encoding'
]);

const CONTENT_TYPES: Record<BodyType, string> = {
	none: '',
	json: 'application/json',
	text: 'text/plain',
	'form-data': 'multipart/form-data',
	'x-www-form-urlencoded': 'application/x-www-form-urlencoded',
	binary: 'application/octet-stream'
};

const TEXT_TYPES = /^(text\/|application\/(json|xml|javascript|xhtml|ld\+json|graphql|x-www-form-urlencoded)\b|image\/svg\+xml)/i;

export class ProxyError extends Error {
	constructor(
		public statusCode: number,
		message: string
	) {
		super(message);
	}
}

function headersToRecord(headers: string[]): ResponseHeaders {
	const record: ResponseHeaders = {};
	for (let i = 0; i < headers.length; i += 2) {
		const key = headers[i].toLowerCase();
		const value = headers[i + 1];
		const existing = record[key];
		if (existing === undefined) record[key] = value;
		else if (Array.isArray(existing)) existing.push(value);
		else record[key] = [existing, value];
	}
	return record;
}

function firstHeader(headers: ResponseHeaders, name: string): string | undefined {
	const value = headers[name.toLowerCase()];
	return Array.isArray(value) ? value[0] : value;
}

async function readLimitedBody(
	body: NodeJS.ReadableStream,
	encoding: string | undefined
): Promise<Buffer> {
	let compressedBytes = 0;
	let decompressedBytes = 0;
	const chunks: Buffer[] = [];
	const source = async function* () {
		for await (const value of body) {
			const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
			compressedBytes += chunk.byteLength;
			if (compressedBytes > MAX_RESPONSE_SIZE) {
				throw new ProxyError(413, 'Response exceeds the 20MB size limit');
			}
			yield chunk;
		}
	};
	const sink = new Writable({
		write(chunk: Buffer, _encoding, callback) {
			decompressedBytes += chunk.byteLength;
			if (decompressedBytes > MAX_RESPONSE_SIZE) {
				callback(new ProxyError(413, 'Decompressed response exceeds the 20MB size limit'));
				return;
			}
			chunks.push(Buffer.from(chunk));
			callback();
		}
	});

	const decoder = (() => {
		switch (encoding?.toLowerCase()) {
			case 'gzip':
				return createGunzip();
			case 'deflate':
				return createInflate();
			case 'br':
				return createBrotliDecompress();
			default:
				return null;
		}
	})();

	if (decoder) await pipeline(source(), decoder, sink);
	else await pipeline(source(), sink);
	return Buffer.concat(chunks, decompressedBytes);
}

function decodeBody(buffer: Buffer, contentType: string): { body: string; isBase64: boolean } {
	const isText = TEXT_TYPES.test(contentType);
	if (isText) {
		try {
			return { body: new TextDecoder('utf-8', { fatal: true }).decode(buffer), isBase64: false };
		} catch {
			// invalid UTF-8 for a text type — fall through to base64
		}
	}
	return { body: buffer.toString('base64'), isBase64: true };
}

export async function proxyRequest(req: ProxyRequest): Promise<ProxyResponse> {
	const { method, url, headers = {}, body, bodyType = 'none', timeoutMs } = req;

	const parsed = new URL(url);
	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new ProxyError(400, 'Only http:// and https:// URLs are supported');
	}
	if (!METHODS.has(method.toUpperCase())) {
		throw new ProxyError(400, `Unsupported method: ${method}`);
	}
	if (timeoutMs !== undefined && (timeoutMs < MIN_TIMEOUT_MS || timeoutMs > MAX_TIMEOUT_MS)) {
		throw new ProxyError(
			400,
			`timeoutMs must be between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`
		);
	}

	const outHeaders: Record<string, string> = {};
	for (const [key, value] of Object.entries(headers)) {
		const lower = key.toLowerCase();
		if (!FORBIDDEN_HEADERS.has(lower) && value !== '') {
			outHeaders[key] = value;
		}
	}

	const hasBody = body !== undefined && body !== '' && !['GET', 'HEAD'].includes(method.toUpperCase());
	if (hasBody && !Object.keys(outHeaders).some((k) => k.toLowerCase() === 'content-type')) {
		const contentType = CONTENT_TYPES[bodyType];
		if (contentType) outHeaders['Content-Type'] = contentType;
	}

	let addresses;
	try {
		addresses = await resolvePublicHost(parsed.hostname);
	} catch {
		throw new ProxyError(400, 'Target host could not be resolved or is not allowed');
	}
	const address = addresses[Math.floor(Math.random() * addresses.length)].address;
	const { connector, timings } = createTimingConnector(address);
	const agent = new Agent({ connections: 1, connect: connector });
	const started = performance.now();

	try {
		const res = await undiciRequest(parsed, {
			method: method.toUpperCase(),
			headers: outHeaders,
			body: hasBody ? body : undefined,
			dispatcher: agent,
			responseHeaders: 'raw',
			headersTimeout: timeoutMs ?? DEFAULT_TIMEOUT_MS,
			bodyTimeout: timeoutMs ?? DEFAULT_TIMEOUT_MS,
			signal: AbortSignal.timeout(timeoutMs ?? DEFAULT_TIMEOUT_MS)
		});

		const ttfbMs = performance.now() - started;
		const headerRecord = headersToRecord(res.headers as unknown as string[]);
		const contentType = (firstHeader(headerRecord, 'content-type') ?? '').split(';')[0];
		const buffer = await readLimitedBody(
			res.body,
			firstHeader(headerRecord, 'content-encoding')
		);

		return {
			status: res.statusCode,
			statusText: res.statusText ?? '',
			headers: headerRecord,
			...decodeBody(buffer, contentType),
			timing: {
				totalMs: performance.now() - started,
				dnsMs: timings.dnsMs,
				tcpMs: timings.tcpMs,
				ttfbMs
			},
			sizeBytes: buffer.byteLength
		};
	} catch (err) {
		if (err instanceof ProxyError) throw err;
		if (
			err instanceof Error &&
			(err.name === 'TimeoutError' || err.name === 'AbortError' || err.name.endsWith('TimeoutError'))
		) {
			throw new ProxyError(504, 'Request timed out');
		}
		if (process.env.NODE_ENV !== 'production' && err instanceof Error) {
			throw new ProxyError(502, err.message);
		}
		throw new ProxyError(502, 'Upstream request failed');
	} finally {
		await agent.close();
	}
}
