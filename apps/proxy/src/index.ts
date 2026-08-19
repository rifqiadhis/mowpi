import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { ProxyRequest } from '@mowpi/shared';
import { proxyRequest, ProxyError } from './proxy.js';

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? '0.0.0.0';
const CORS_ORIGINS = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean);

const app = Fastify({ bodyLimit: 25 * 1024 * 1024 });

await app.register(cors, { origin: CORS_ORIGINS });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

app.post('/api/proxy', async (req, reply) => {
	const body = req.body as ProxyRequest;
	if (!body || typeof body !== 'object' || typeof body.url !== 'string') {
		return reply.code(400).send({ error: 'Invalid request body' });
	}
	try {
		return await proxyRequest(body);
	} catch (err) {
		if (err instanceof ProxyError) {
			return reply.code(err.statusCode).send({ error: err.message });
		}
		throw err;
	}
});

try {
	await app.listen({ port: PORT, host: HOST });
	console.log(`Proxy listening on http://${HOST}:${PORT}`);
} catch (err) {
	app.log.error(err);
	process.exit(1);
}