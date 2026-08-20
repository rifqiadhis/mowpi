<script lang="ts">
	import { requestState } from '$lib/store.svelte';
	import JsonTree from './JsonTree.svelte';

	type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
	}

	function statusPill(status: number): string {
		if (status >= 200 && status < 300) return 'bg-ok/15 text-ok border-ok/40';
		if (status >= 300 && status < 400) return 'bg-accent/15 text-accent border-accent/40';
		if (status >= 400 && status < 500) return 'bg-warn/15 text-warn border-warn/40';
		return 'bg-err/15 text-err border-err/40';
	}

	function prettyJson(body: string): string {
		try {
			return JSON.stringify(JSON.parse(body), null, 2);
		} catch {
			return body;
		}
	}

	const response = $derived(requestState.response);
	const contentType = $derived((response?.headers['content-type'] ?? '').split(';')[0].trim());
	const isJson = $derived(
		contentType.includes('application/json') || contentType.endsWith('+json')
	);
	const isHtml = $derived(contentType === 'text/html');
	const isImage = $derived(contentType.startsWith('image/'));
	const parsedJson = $derived.by(() => {
		if (!response || !isJson) return null;
		try {
			return JSON.parse(response.body) as JsonValue;
		} catch {
			return null;
		}
	});
	const bodyText = $derived(response ? prettyJson(response.body) : '');
	const headerEntries = $derived(response ? Object.entries(response.headers) : []);
	const imageSrc = $derived(
		response?.isBase64 && isImage ? `data:${contentType};base64,${response.body}` : ''
	);

	type View = 'pretty' | 'raw' | 'preview';
	const availableViews = $derived.by((): View[] => {
		if (!response) return [];
		if (response.isBase64) return [];
		if (isJson) return ['pretty', 'raw'];
		if (isHtml) return ['preview', 'raw'];
		return ['pretty', 'raw'];
	});
	let view = $state<View>('raw');
	$effect(() => {
		if (!availableViews.includes(view)) {
			view = availableViews[0] ?? 'pretty';
		}
	});

	let tab = $state<'body' | 'headers'>('body');
</script>

<div class="flex h-full flex-col">
	<div class="flex items-center gap-3 border-b border-edge bg-panel px-3 py-2">
		{#if response}
			<span
				class={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${statusPill(response.status)}`}
			>
				{response.status}
			</span>
			<span class="text-xs text-muted">{response.statusText || 'OK'}</span>
			<span class="text-muted">·</span>
			<span
				class="text-xs text-muted underline decoration-dotted underline-offset-2"
				title={`DNS ${Math.round(response.timing.dnsMs)} ms · TCP ${Math.round(response.timing.tcpMs)} ms · TTFB ${Math.round(response.timing.ttfbMs)} ms`}
			>
				{Math.round(response.timing.totalMs)} ms
			</span>
			<span class="text-muted">·</span>
			<span class="text-xs text-muted">{formatBytes(response.sizeBytes)}</span>
			<span class="text-muted">·</span>
			<span class="max-w-64 truncate font-mono text-xs text-muted">{contentType || '—'}</span>
			<div class="flex-1"></div>
			{#if !response.isBase64}
				<div class="flex items-center gap-1">
					{#each availableViews as v (v)}
						<button
							class={`rounded-md px-2 py-1 text-xs transition-colors ${view === v ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'}`}
							onclick={() => (view = v)}
						>
							{v.charAt(0).toUpperCase() + v.slice(1)}
						</button>
					{/each}
				</div>
			{/if}
			<button
				class={`rounded-md px-2 py-1 text-xs transition-colors ${tab === 'body' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'}`}
				onclick={() => (tab = 'body')}
			>
				Body
			</button>
			<button
				class={`rounded-md px-2 py-1 text-xs transition-colors ${tab === 'headers' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'}`}
				onclick={() => (tab = 'headers')}
			>
				Headers ({headerEntries.length})
			</button>
		{:else if requestState.sending}
			<span class="flex items-center gap-2 text-sm text-muted">
				<span
					class="inline-block size-3 animate-spin rounded-full border-2 border-edge border-t-accent"
				></span>
				Sending request…
			</span>
		{:else if requestState.error}
			<span class="text-sm text-err">{requestState.error}</span>
		{:else}
			<span class="text-sm text-muted">Send a request to see the response</span>
		{/if}
	</div>

	{#if response}
		{#if tab === 'headers'}
			<div class="overflow-auto p-3">
				<div class="flex flex-col gap-1">
					{#each headerEntries as [key, value] (key)}
						<div
							class="grid grid-cols-[minmax(10rem,1fr)_2fr] gap-3 rounded-md px-2 py-1 font-mono text-xs hover:bg-panel"
						>
							<span class="text-muted">{key}</span>
							<span class="break-all text-ink">{value}</span>
						</div>
					{/each}
				</div>
			</div>
		{:else if response.isBase64 && isImage}
			<div class="flex flex-1 items-center justify-center overflow-auto p-4">
				<img
					src={imageSrc}
					alt="Response preview"
					class="max-h-full max-w-full rounded border border-edge"
				/>
			</div>
		{:else if response.isBase64}
			<div class="flex flex-col items-start gap-3 p-4">
				<p class="text-sm text-muted">
					Binary response ({formatBytes(response.sizeBytes)}) — preview not available.
				</p>
				<button
					class="rounded-md bg-accent px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
					onclick={() => {
						const a = document.createElement('a');
						a.href = `data:${contentType || 'application/octet-stream'};base64,${response.body}`;
						a.download = 'download.bin';
						a.click();
					}}
				>
					Download
				</button>
			</div>
		{:else if view === 'preview' && isHtml}
			<iframe
				class="h-full w-full flex-1 border-0 bg-white"
				sandbox=""
				srcdoc={response.body}
				title="HTML preview"
			></iframe>
		{:else if view === 'pretty' && parsedJson}
			<div class="flex-1 overflow-auto p-3">
				<JsonTree value={parsedJson} />
			</div>
		{:else}
			<pre
				class="flex-1 overflow-auto whitespace-pre-wrap break-all p-3 font-mono text-xs leading-relaxed text-ink">{bodyText}</pre>
		{/if}
	{:else}
		<div class="flex flex-1 items-center justify-center p-4">
			<div class="text-center">
				<p class="text-sm text-muted">No response yet</p>
				<p class="mt-1 text-xs text-muted/60">Set a URL and press Send</p>
			</div>
		</div>
	{/if}
</div>
