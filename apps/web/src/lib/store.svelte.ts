import type { AuthConfig, BodyType, ProxyResponse } from '@mowpi/shared';
import { applyParams, buildProxyRequest, parseParams, type KeyValue } from './request';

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
		const payload = buildProxyRequest(this);
		this.sending = true;
		this.error = null;
		try {
			const res = await fetch(`${PROXY_URL}/api/proxy`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const data = await res.json();
			if (!res.ok) {
				this.error = data.error ?? `Request failed with status ${res.status}`;
				this.response = null;
				return;
			}
			this.response = data;
		} catch (e) {
			this.error = e instanceof Error ? e.message : 'Request failed';
			this.response = null;
		} finally {
			this.sending = false;
		}
	}
}

export const requestState = new RequestStore();
