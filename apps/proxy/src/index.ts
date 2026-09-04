import { buildApp } from './app.js';

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? '0.0.0.0';

if (!Number.isSafeInteger(PORT) || PORT < 1 || PORT > 65_535) {
	throw new Error('PORT must be an integer between 1 and 65535');
}
const app = await buildApp();

try {
	await app.listen({ port: PORT, host: HOST });
	console.log(`Proxy listening on http://${HOST}:${PORT}`);
} catch (err) {
	app.log.error(err);
	process.exit(1);
}
