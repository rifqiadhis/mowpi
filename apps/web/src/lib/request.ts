import type { AuthConfig, BodyType, ProxyRequest } from '@mowpi/shared';

export interface KeyValue {
	key: string;
	value: string;
	enabled: boolean;
}

export interface RequestDraft {
	method: string;
	url: string;
	params: KeyValue[];
	headers: KeyValue[];
	bodyType: BodyType;
	body: string;
	formData: KeyValue[];
	urlEncoded: KeyValue[];
	auth: AuthConfig;
}

export function serializeParams(params: KeyValue[]): string {
	const pairs = params.filter((p) => p.enabled && p.key !== '');
	return pairs.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join('&');
}

export function parseParams(query: string): KeyValue[] {
	const params = new URLSearchParams(query);
	return [...params.entries()].map(([key, value]) => ({ key, value, enabled: true }));
}

export function stripQuery(url: string): string {
	const hash = url.indexOf('#');
	const query = url.indexOf('?');
	const end = query === -1 ? (hash === -1 ? url.length : hash) : query;
	return url.slice(0, end);
}

export function applyParams(url: string, params: KeyValue[]): string {
	const base = stripQuery(url);
	const qs = serializeParams(params);
	const hashIndex = url.indexOf('#');
	const fragment = hashIndex === -1 ? '' : url.slice(hashIndex);
	return `${qs ? `${base}?${qs}` : base}${fragment}`;
}

function serializeFormData(pairs: KeyValue[]): { body: string; boundary: string } {
	const boundary = `----mowpi${Math.random().toString(16).slice(2)}`;
	const parts = pairs
		.filter((p) => p.enabled && p.key !== '')
		.map(
			(p) =>
				`--${boundary}\r\nContent-Disposition: form-data; name="${p.key}"\r\n\r\n${p.value}\r\n`
		);
	return { body: parts.join('') + `--${boundary}--\r\n`, boundary };
}

function applyAuth(auth: AuthConfig, headers: Record<string, string>, params: KeyValue[]): void {
	switch (auth.type) {
		case 'none':
			return;
		case 'bearer':
			headers.Authorization = `Bearer ${auth.token}`;
			return;
		case 'basic':
			headers.Authorization = `Basic ${bytesToBase64(
				new TextEncoder().encode(`${auth.username}:${auth.password}`)
			)}`;
			return;
		case 'apiKey':
			if (auth.in === 'header') {
				headers[auth.key] = auth.value;
			} else {
				params.push({ key: auth.key, value: auth.value, enabled: true });
			}
	}
}

function bytesToBase64(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

export function buildProxyRequest(draft: RequestDraft): ProxyRequest {
	const headers: Record<string, string> = {};
	for (const h of draft.headers) {
		if (h.enabled && h.key.trim() !== '') headers[h.key] = h.value;
	}
	const params = [...draft.params];
	applyAuth(draft.auth, headers, params);

	let body: string | undefined;
	const headerOverrides: Record<string, string> = {};
	switch (draft.bodyType) {
		case 'json':
		case 'text':
		case 'binary':
			body = draft.body;
			break;
		case 'form-data': {
			const { body: formBody, boundary } = serializeFormData(draft.formData);
			body = formBody;
			headerOverrides['Content-Type'] = `multipart/form-data; boundary=${boundary}`;
			break;
		}
		case 'x-www-form-urlencoded':
			body = serializeParams(draft.urlEncoded);
			break;
		case 'none':
			break;
	}

	const url = applyParams(draft.url, params);
	return {
		method: draft.method,
		url,
		headers: { ...headers, ...headerOverrides },
		body,
		bodyType: draft.bodyType
	};
}
