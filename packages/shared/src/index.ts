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

export type ResponseHeaders = Record<string, string | string[]>;

export interface ProxyResponse {
	status: number;
	statusText: string;
	headers: ResponseHeaders;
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

export interface KeyValue {
	key: string;
	value: string;
	enabled: boolean;
}

export interface RequestSnapshot {
	method: string;
	url: string;
	headers: KeyValue[];
	params: KeyValue[];
	bodyType: BodyType;
	body: string;
	formData: KeyValue[];
	urlEncoded: KeyValue[];
	auth: AuthConfig;
}

export interface Collection {
	id: string;
	name: string;
	parentId: string | null;
	createdAt: number;
	updatedAt: number;
}

export interface SavedRequest {
	id: string;
	collectionId: string | null;
	name: string;
	order: number;
	request: RequestSnapshot;
	updatedAt: number;
}

export interface Environment {
	id: string;
	name: string;
	variables: KeyValue[];
	isActive: boolean;
}

export interface HistoryEntry {
	id: string;
	request: RequestSnapshot;
	response: {
		status: number;
		statusText: string;
		headers: ResponseHeaders;
		body: string;
		timing: ProxyTiming;
		sizeBytes: number;
	} | null;
	error?: string;
	sentAt: number;
}
