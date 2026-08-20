<script lang="ts">
	import { requestState } from '$lib/store.svelte';

	function prettyJson(body: string): string {
		try {
			return JSON.stringify(JSON.parse(body), null, 2);
		} catch {
			return body;
		}
	}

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

	const response = $derived(requestState.response);
	const contentType = $derived(response?.headers['content-type'] ?? '');
	const isJson = $derived(contentType.includes('application/json'));
	const bodyText = $derived(response ? (isJson ? prettyJson(response.body) : response.body) : '');
	const headerEntries = $derived(response ? Object.entries(response.headers) : []);

	let view = $state<'body' | 'headers'>('body');
</script>

<div class="flex h-full flex-col">
	<div class="flex items-center gap-3 border-b border-edge bg-panel px-3 py-2">
		{#if response}
			<span
				class={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${statusPill(response.status)}`}
			>
				{response.status}
			</span>
			<span class="text-xs text-muted">{Math.round(response.timing.totalMs)} ms</span>
			<span class="text-xs text-muted">·</span>
			<span class="text-xs text-muted">{formatBytes(response.sizeBytes)}</span>
			<div class="flex-1"></div>
			<button
				class={`rounded-md px-2 py-1 text-xs transition-colors ${view === 'body' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'}`}
				onclick={() => (view = 'body')}
			>
				Body
			</button>
			<button
				class={`rounded-md px-2 py-1 text-xs transition-colors ${view === 'headers' ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink'}`}
				onclick={() => (view = 'headers')}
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
		{#if view === 'headers'}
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
