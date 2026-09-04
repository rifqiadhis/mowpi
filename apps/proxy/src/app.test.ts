import assert from 'node:assert/strict';
import test from 'node:test';
import { buildApp } from './app.js';

test('validates the proxy request body before the handler', async (t) => {
	const app = await buildApp();
	t.after(() => app.close());

	const response = await app.inject({
		method: 'POST',
		url: '/api/proxy',
		payload: {
			method: 'TRACE',
			url: 'https://example.com',
			headers: {},
			bodyType: 'none'
		}
	});

	assert.equal(response.statusCode, 400);
});

test('rejects private target addresses', async (t) => {
	const app = await buildApp();
	t.after(() => app.close());

	const response = await app.inject({
		method: 'POST',
		url: '/api/proxy',
		payload: {
			method: 'GET',
			url: 'http://127.0.0.1:3000',
			headers: {},
			bodyType: 'none'
		}
	});

	assert.equal(response.statusCode, 400);
	assert.equal(response.json().error, 'Target host could not be resolved or is not allowed');
});

test('bounds request timeouts', async (t) => {
	const app = await buildApp();
	t.after(() => app.close());

	const response = await app.inject({
		method: 'POST',
		url: '/api/proxy',
		payload: {
			method: 'GET',
			url: 'https://example.com',
			headers: {},
			bodyType: 'none',
			timeoutMs: 1
		}
	});

	assert.equal(response.statusCode, 400);
});
