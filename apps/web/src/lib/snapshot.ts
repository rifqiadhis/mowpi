import type { AuthConfig, RequestSnapshot } from '@mowpi/shared';
import { requestState } from './store.svelte';

function cloneAuth(auth: AuthConfig): AuthConfig {
	switch (auth.type) {
		case 'none':
			return { type: 'none' };
		case 'bearer':
			return { type: 'bearer', token: auth.token };
		case 'basic':
			return { type: 'basic', username: auth.username, password: auth.password };
		case 'apiKey':
			return { type: 'apiKey', key: auth.key, value: auth.value, in: auth.in };
	}
}

export function snapshotRequest(): RequestSnapshot {
	return {
		method: requestState.method,
		url: requestState.url,
		headers: requestState.headers.map((h) => ({ ...h })),
		params: requestState.params.map((p) => ({ ...p })),
		bodyType: requestState.bodyType,
		body: requestState.body,
		formData: requestState.formData.map((f) => ({ ...f })),
		urlEncoded: requestState.urlEncoded.map((u) => ({ ...u })),
		auth: cloneAuth(requestState.auth)
	};
}

export function applySnapshot(snapshot: RequestSnapshot): void {
	requestState.method = snapshot.method;
	requestState.url = snapshot.url;
	requestState.headers = snapshot.headers.map((h) => ({ ...h }));
	requestState.params = snapshot.params.map((p) => ({ ...p }));
	requestState.bodyType = snapshot.bodyType;
	requestState.body = snapshot.body;
	requestState.formData = snapshot.formData.map((f) => ({ ...f }));
	requestState.urlEncoded = snapshot.urlEncoded.map((u) => ({ ...u }));
	requestState.auth = cloneAuth(snapshot.auth);
	requestState.response = null;
	requestState.error = null;
}
