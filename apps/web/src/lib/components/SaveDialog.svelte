<script lang="ts">
	import { collectionsStore } from '$lib/collections.svelte';
	import FolderPicker from './FolderPicker.svelte';

	let {
		mode = 'save',
		initialName,
		initialFolderId,
		onClose
	}: {
		mode?: 'save' | 'saveAs';
		initialName: string;
		initialFolderId: string | null;
		onClose: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let name = $state(initialName);
	// svelte-ignore state_referenced_locally
	let folderId = $state(initialFolderId);
	let saving = $state(false);

	const currentId = $derived(collectionsStore.currentId);
	const isNew = $derived(
		!currentId || !collectionsStore.savedRequests.some((r) => r.id === currentId)
	);
	const isSaveAs = $derived(mode === 'saveAs');

	async function save() {
		if (saving) return;
		saving = true;
		try {
			if (isSaveAs) {
				await collectionsStore.saveAsCurrentRequest(name.trim() || 'Untitled', folderId);
			} else {
				await collectionsStore.saveCurrentRequest(name.trim() || 'Untitled', folderId);
			}
			onClose();
		} finally {
			saving = false;
		}
	}
</script>

<div
	class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
	role="dialog"
	tabindex="-1"
	aria-modal="true"
	aria-label="Save request"
	onclick={(e) => {
		if (e.target === e.currentTarget) onClose();
	}}
	onkeydown={(e) => {
		if (e.key === 'Escape') onClose();
	}}
>
	<div class="flex w-96 flex-col gap-3 rounded-lg border border-edge bg-panel p-4 shadow-xl">
		<h2 class="text-sm font-semibold">
			{isSaveAs ? 'Save request as' : isNew ? 'Save request' : 'Update request'}
		</h2>
		<div class="flex flex-col gap-1">
			<label class="text-xs text-muted" for="save-name">Name</label>
			<input
				id="save-name"
				class="rounded-md border border-edge bg-panel2 px-2 py-1.5 font-mono text-xs outline-none focus:border-accent"
				bind:value={name}
				placeholder="My Request"
				onkeydown={(e) => {
					if (e.key === 'Enter') save();
				}}
			/>
		</div>
		<div class="flex flex-col gap-1">
			<label class="text-xs text-muted" for="save-folder">Folder</label>
			<div
				id="save-folder"
				class="max-h-48 overflow-auto rounded-md border border-edge bg-panel2 p-1"
			>
				<button
					class={`w-full rounded px-2 py-1 text-left text-xs ${folderId === null ? 'bg-accent text-white' : 'text-ink hover:bg-panel'}`}
					onclick={() => (folderId = null)}
				>
					(No folder)
				</button>
				{#each collectionsStore.tree as node (node.id)}
					<FolderPicker nodes={[node]} selected={folderId} onPick={(id) => (folderId = id)} />
				{/each}
			</div>
		</div>
		<div class="flex justify-end gap-2">
			<button class="rounded-md px-3 py-1.5 text-xs text-muted hover:text-ink" onclick={onClose}>
				Cancel
			</button>
			<button
				class="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-strong disabled:opacity-50"
				onclick={save}
				disabled={saving}
			>
				{saving ? 'Saving…' : isSaveAs ? 'Save' : isNew ? 'Save' : 'Update'}
			</button>
		</div>
	</div>
</div>
