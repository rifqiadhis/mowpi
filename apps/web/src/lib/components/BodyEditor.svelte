<script lang="ts">
	import type { BodyType } from '@mowpi/shared';
	import Monaco from './Monaco.svelte';
	import KeyValueEditor from './KeyValueEditor.svelte';
	import { requestState } from '$lib/store.svelte';

	const bodyTypes: { value: BodyType; label: string }[] = [
		{ value: 'none', label: 'none' },
		{ value: 'json', label: 'json' },
		{ value: 'text', label: 'text' },
		{ value: 'form-data', label: 'form-data' },
		{ value: 'x-www-form-urlencoded', label: 'x-www-form-urlencoded' },
		{ value: 'binary', label: 'binary' }
	];

	const languages: { value: string; label: string }[] = [
		{ value: 'json', label: 'JSON' },
		{ value: 'xml', label: 'XML' },
		{ value: 'plaintext', label: 'Text' }
	];

	let rawLanguage = $state('json');
</script>

<div class="flex flex-col gap-2">
	<div class="flex items-center gap-1">
		{#each bodyTypes as t (t.value)}
			<button
				class={`rounded px-2 py-1 text-xs ${requestState.bodyType === t.value ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}
				onclick={() => {
					requestState.bodyType = t.value;
					if (t.value === 'json') rawLanguage = 'json';
				}}
			>
				{t.label}
			</button>
		{/each}
	</div>

	{#if requestState.bodyType === 'json' || requestState.bodyType === 'text' || requestState.bodyType === 'binary'}
		{#if requestState.bodyType === 'json'}
			<div class="flex items-center gap-1">
				<span class="text-xs text-muted">Language</span>
				<select
					class="rounded border border-edge bg-panel px-2 py-1 text-xs outline-none"
					bind:value={rawLanguage}
				>
					{#each languages as l (l.value)}
						<option value={l.value}>{l.label}</option>
					{/each}
				</select>
			</div>
		{/if}
		<Monaco
			value={requestState.body}
			language={requestState.bodyType === 'json' ? rawLanguage : 'plaintext'}
			onChange={(v) => (requestState.body = v)}
		/>
	{:else if requestState.bodyType === 'form-data'}
		<KeyValueEditor rows={requestState.formData} keyPlaceholder="Field" />
	{:else if requestState.bodyType === 'x-www-form-urlencoded'}
		<KeyValueEditor rows={requestState.urlEncoded} />
	{:else}
		<p class="text-xs text-muted">This request has no body.</p>
	{/if}
</div>
