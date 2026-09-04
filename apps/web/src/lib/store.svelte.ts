import type { AuthConfig, BodyType, ProxyResponse, RequestSnapshot } from '@mowpi/shared';
import { applyParams, buildProxyRequest, parseParams, type KeyValue } from './request';
import { db, uid } from './db';
import { snapshotRequest } from './snapshot';

const PROXY_URL = import.meta.env.PUBLIC_PROXY_URL ?? 'http://localhost:8787';

class RequestStore {
	method = $state('GET');
	url = $state('');
	params = $state<KeyValue[]>([]);
	headers = $state<KeyValue[]>([]);
	bodyType = $state<BodyType>('none');
	body = $state('');
	formData = $state<KeyValue[]>([]);
	urlEncoded = $state<KeyValue[]>([]);
	auth = $state<AuthConfig>({ type: 'none' });

	sending = $state(false);
	response = $state<ProxyResponse | null>(null);
	error = $state<string | null>(null);

	#syncing = false;

	onUrlInput(value: string) {
		if (this.#syncing) return;
		this.url = value;
	}

	commitUrl() {
		if (!this.url.includes('?')) {
			this.params = [];
			return;
		}
		this.params = parseParams(this.url.split('?')[1].split('#')[0]);
	}

	updateUrlFromParams() {
		this.#syncing = true;
		this.url = applyParams(this.url, this.params);
		this.#syncing = false;
	}

	async send() {
		this.sending = true;
		this.error = null;
		this.response = null;
		let requestSnapshot: RequestSnapshot | null = null;
		try {
			requestSnapshot = snapshotRequest();
			const payload = buildProxyRequest(this);
			const res = await fetch(`${PROXY_URL}/api/proxy`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const data = await res.json();
			if (!res.ok) {
				this.error = data.error ?? `Request failed with status ${res.status}`;
				await logHistory(requestSnapshot, null, this.error);
				return;
			}
			this.response = data;
			await logHistory(requestSnapshot, data, undefined);
		} catch (e) {
			this.error = e instanceof Error ? e.message : 'Request failed';
			if (requestSnapshot) await logHistory(requestSnapshot, null, this.error);
		} finally {
			this.sending = false;
		}
	}
}

async function logHistory(
	request: RequestSnapshot,
	response: ProxyResponse | null,
	error: string | null | undefined
) {
	try {
		await db.history.add({
			id: uid(),
			request,
			response: response
				? {
						status: response.status,
						statusText: response.statusText,
						headers: response.headers,
						body: response.body,
						timing: response.timing,
						sizeBytes: response.sizeBytes
					}
				: null,
			error: error ?? undefined,
			sentAt: Date.now()
		});
	} catch {
		// history logging is best-effort; never block the send result
	}
}

export const requestState = new RequestStore();
