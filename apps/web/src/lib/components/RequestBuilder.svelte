<script lang="ts">
	import { requestState } from '$lib/store.svelte';
	import { collectionsStore } from '$lib/collections.svelte';
	import KeyValueEditor from './KeyValueEditor.svelte';
	import BodyEditor from './BodyEditor.svelte';
	import AuthEditor from './AuthEditor.svelte';
	import SaveDialog from './SaveDialog.svelte';

	const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
	const methodStyle: Record<string, string> = {
		GET: 'bg-get/15 text-get border-get/40',
		POST: 'bg-post/15 text-post border-post/40',
		PUT: 'bg-put/15 text-put border-put/40',
		PATCH: 'bg-patch/15 text-patch border-patch/40',
		DELETE: 'bg-delete/15 text-delete border-delete/40',
		HEAD: 'bg-head/15 text-head border-head/40',
		OPTIONS: 'bg-options/15 text-options border-options/40'
	};

	const tabs = ['Params', 'Headers', 'Body', 'Auth'] as const;
	let activeTab = $state<(typeof tabs)[number]>('Params');

	let saveOpen = $state(false);
	let saveMode = $state<'save' | 'saveAs'>('save');
	const currentName = $derived(
		collectionsStore.currentId
			? collectionsStore.savedRequests.find((r) => r.id === collectionsStore.currentId)?.name
			: undefined
	);
	const saveFolderId = $derived.by(() => {
		const selectedFolder = collectionsStore.collections.find(
			(folder) => folder.id === collectionsStore.selectedId
		);
		if (selectedFolder) return selectedFolder.id;
		return (
			collectionsStore.savedRequests.find((request) => request.id === collectionsStore.currentId)
				?.collectionId ?? null
		);
	});

	const headerPresets = [
		{ key: 'Content-Type', value: 'application/json' },
		{ key: 'Accept', value: 'application/json' },
		{ key: 'Accept-Language', value: 'en-US,en;q=0.9' },
		{ key: 'User-Agent', value: 'Mowpi/0.1' },
		{ key: 'Cache-Control', value: 'no-cache' }
	];

	function addHeaderPreset() {
		for (const preset of headerPresets) {
			if (requestState.headers.every((h) => h.key.toLowerCase() !== preset.key.toLowerCase())) {
				requestState.headers.push({ key: preset.key, value: preset.value, enabled: true });
				return;
			}
		}
	}
</script>

{#if saveOpen}
	<SaveDialog
		mode={saveMode}
		initialName={currentName ?? requestState.url}
		initialFolderId={saveFolderId}
		onClose={() => (saveOpen = false)}
	/>
{/if}

<div class="flex flex-col gap-2 p-3">
	<div class="flex items-center gap-2">
		{#if currentName}
			<span class="min-w-0 flex-1 truncate font-mono text-sm font-semibold text-ink">
				{currentName}
			</span>
		{:else}
			<span class="flex-1"></span>
		{/if}
		<div class="flex items-center gap-1.5">
			{#if currentName}
				<button
					class="rounded-md border border-edge px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent"
					onclick={() => collectionsStore.save()}
				>
					Save
				</button>
			{/if}
			<button
				class="rounded-md border border-edge px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent"
				onclick={() => {
					saveMode = 'saveAs';
					saveOpen = true;
				}}
			>
				Save As…
			</button>
		</div>
	</div>
	<div class="flex items-center gap-2">
		<select
			class={`h-9 rounded-md border px-2 font-mono text-sm font-bold outline-none ${methodStyle[requestState.method] ?? 'text-ink'}`}
			value={requestState.method}
			onchange={(e) => (requestState.method = e.currentTarget.value)}
			title="HTTP method"
		>
			{#each methods as m (m)}
				<option value={m}>{m}</option>
			{/each}
		</select>
		<input
			class="h-9 min-w-0 flex-1 rounded-md border border-edge bg-panel px-3 font-mono text-sm outline-none transition-colors focus:border-accent"
			placeholder="https://api.example.com/users?limit=10"
			value={requestState.url}
			oninput={(e) => requestState.onUrlInput(e.currentTarget.value)}
			onkeydown={(e) => {
				if (e.key === 'Enter') {
					requestState.commitUrl();
					requestState.send();
				}
			}}
			onblur={() => requestState.commitUrl()}
		/>
		<button
			class="h-9 rounded-md bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong disabled:opacity-50"
			disabled={requestState.sending}
			onclick={() => {
				requestState.commitUrl();
				requestState.send();
			}}
		>
			{requestState.sending ? 'Sending…' : 'Send'}
		</button>
	</div>

	<div class="flex items-center gap-1">
		{#each tabs as tab (tab)}
			<button
				class={`rounded-t-md border-b-2 px-4 py-1.5 text-sm font-medium transition-colors ${activeTab === tab ? 'border-accent bg-panel text-ink' : 'border-transparent text-muted hover:bg-panel/40 hover:text-ink'}`}
				onclick={() => (activeTab = tab)}
			>
				{tab}
			</button>
		{/each}
	</div>

	<div class="min-h-40 overflow-auto rounded-md border border-edge bg-panel p-2">
		{#if activeTab === 'Params'}
			<KeyValueEditor
				rows={requestState.params}
				onchange={() => requestState.updateUrlFromParams()}
			/>
		{:else if activeTab === 'Headers'}
			<div class="flex flex-col gap-2">
				<button
					class="self-start rounded-md border border-edge px-2 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-ink"
					onclick={addHeaderPreset}
				>
					+ Add common header
				</button>
				<KeyValueEditor rows={requestState.headers} />
			</div>
		{:else if activeTab === 'Body'}
			<BodyEditor />
		{:else if activeTab === 'Auth'}
			<AuthEditor />
		{/if}
	</div>
</div>
