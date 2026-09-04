import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { ProxyRequest } from '@mowpi/shared';
import {
	proxyRequest,
	ProxyError,
	DEFAULT_TIMEOUT_MS,
	MIN_TIMEOUT_MS,
	MAX_TIMEOUT_MS
} from './proxy.js';

const CORS_ORIGINS = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
	.split(',')
	.map((value) => value.trim())
	.filter(Boolean);
const configuredConcurrency = Number(process.env.MAX_CONCURRENT_REQUESTS ?? 20);
const MAX_CONCURRENT_REQUESTS =
	Number.isSafeInteger(configuredConcurrency) && configuredConcurrency > 0 ? configuredConcurrency : 20;
const configuredTrustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
const TRUST_PROXY_HOPS =
	Number.isSafeInteger(configuredTrustProxyHops) && configuredTrustProxyHops > 0
		? configuredTrustProxyHops
		: 0;

const proxyRequestSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['method', 'url', 'headers', 'bodyType'],
	properties: {
		method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] },
		url: { type: 'string', minLength: 1, maxLength: 8192, pattern: '^https?://' },
		headers: {
			type: 'object',
			maxProperties: 100,
			propertyNames: { minLength: 1, maxLength: 256 },
			additionalProperties: { type: 'string', maxLength: 16_384 }
		},
		body: { type: 'string', maxLength: 25 * 1024 * 1024 },
		bodyType: {
			type: 'string',
			enum: ['none', 'json', 'text', 'form-data', 'x-www-form-urlencoded', 'binary']
		},
		timeoutMs: {
			type: 'integer',
			minimum: MIN_TIMEOUT_MS,
			maximum: MAX_TIMEOUT_MS,
			default: DEFAULT_TIMEOUT_MS
		}
	}
} as const;

export async function buildApp() {
	const app = Fastify({
		bodyLimit: 25 * 1024 * 1024,
		trustProxy: TRUST_PROXY_HOPS || false
	});
	let activeRequests = 0;

	await app.register(cors, { origin: CORS_ORIGINS });
	await app.register(rateLimit, {
		max: 100,
		timeWindow: '1 minute',
		keyGenerator: (req) => req.ip
	});

	app.post<{ Body: ProxyRequest }>(
		'/api/proxy',
		{ schema: { body: proxyRequestSchema } },
		async (req, reply) => {
			if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
				return reply.code(503).send({ error: 'Proxy is busy; try again shortly' });
			}
			activeRequests += 1;
			try {
				return await proxyRequest(req.body);
			} catch (err) {
				if (err instanceof ProxyError) {
					return reply.code(err.statusCode).send({ error: err.message });
				}
				throw err;
			} finally {
				activeRequests -= 1;
			}
		}
	);

	return app;
}
