import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublicAddress, resolvePublicHost } from './security.js';

test('rejects private and special IPv4 addresses', () => {
	for (const address of [
		'0.0.0.0',
		'10.1.2.3',
		'100.64.0.1',
		'127.0.0.1',
		'169.254.169.254',
		'172.16.0.1',
		'192.168.1.1',
		'224.0.0.1'
	]) {
		assert.equal(isPublicAddress(address), false, address);
	}
});

test('rejects private and special IPv6 addresses', () => {
	for (const address of ['::', '::1', '::ffff:127.0.0.1', 'fc00::1', 'fe80::1', 'ff02::1']) {
		assert.equal(isPublicAddress(address), false, address);
	}
});

test('allows public IP addresses', () => {
	assert.equal(isPublicAddress('8.8.8.8'), true);
	assert.equal(isPublicAddress('2606:4700:4700::1111'), true);
});

test('rejects localhost without DNS resolution', async () => {
	await assert.rejects(resolvePublicHost('localhost'), /not allowed/);
	await assert.rejects(resolvePublicHost('service.localhost'), /not allowed/);
	await assert.rejects(resolvePublicHost('[::1]'), /not allowed/);
});
