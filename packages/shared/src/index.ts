export type BodyType =
	| 'none'
	| 'json'
	| 'text'
	| 'form-data'
	| 'x-www-form-urlencoded'
	| 'binary';

export interface ProxyRequest {
	method: string;
	url: string;
	headers: Record<string, string>;
	body?: string;
	bodyType: BodyType;
	timeoutMs?: number;
}

export interface ProxyTiming {
	totalMs: number;
	dnsMs: number;
	tcpMs: number;
	ttfbMs: number;
}

export interface ProxyResponse {
	status: number;
	statusText: string;
	headers: Record<string, string>;
	body: string;
	isBase64: boolean;
	timing: ProxyTiming;
	sizeBytes: number;
}

export interface ProxyError {
	error: string;
}

export type AuthConfig =
	| { type: 'none' }
	| { type: 'bearer'; token: string }
	| { type: 'basic'; username: string; password: string }
	| { type: 'apiKey'; key: string; value: string; in: 'header' | 'query' };