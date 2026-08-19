import { Agent, request as undiciRequest } from 'undici';
import { gunzipSync, inflateSync, brotliDecompressSync } from 'node:zlib';
import type { BodyType, ProxyRequest, ProxyResponse } from '@mowpi/shared';
import { createTimingConnector } from './timing.js';

const MAX_RESPONSE_SIZE = 20 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 30_000;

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

function decompress(buffer: Buffer, encoding: string | undefined): Buffer {
	switch (encoding?.toLowerCase()) {
		case 'gzip':
			return gunzipSync(buffer);
		case 'deflate':
			return inflateSync(buffer);
		case 'br':
			return brotliDecompressSync(buffer);
		default:
			return buffer;
	}
}

function headersToRecord(headers: string[]): Record<string, string> {
	const record: Record<string, string> = {};
	for (let i = 0; i < headers.length; i += 2) {
		const key = headers[i];
		const value = headers[i + 1];
		record[key] = record[key] ? `${record[key]}, ${value}` : value;
	}
	return record;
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

	const { connector, timings } = createTimingConnector();
	const agent = new Agent({ connections: 1, connect: connector });
	const started = performance.now();

	try {
		const res = await undiciRequest(parsed, {
			method: method.toUpperCase(),
			headers: outHeaders,
			body: hasBody ? body : undefined,
			dispatcher: agent,
			responseHeaders: 'raw',
			signal: AbortSignal.timeout(timeoutMs ?? DEFAULT_TIMEOUT_MS)
		});

		const ttfbMs = performance.now() - started;
		const raw = Buffer.from(await res.body.arrayBuffer());
		if (raw.byteLength > MAX_RESPONSE_SIZE) {
			throw new ProxyError(413, 'Response exceeds the 20MB size limit');
		}

		const headerRecord = headersToRecord(res.headers as unknown as string[]);
		const contentType = (headerRecord['content-type'] ?? '').split(';')[0];
		const buffer = decompress(raw, headerRecord['content-encoding']);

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
		if (err instanceof Error && err.name === 'TimeoutError') {
			throw new ProxyError(504, 'Request timed out');
		}
		throw new ProxyError(502, err instanceof Error ? err.message : 'Upstream request failed');
	} finally {
		await agent.close();
	}
}