<script lang="ts">
	import { collectionsStore } from '$lib/collections.svelte';
	import CollectionTree from './CollectionTree.svelte';

	const hasItems = $derived(collectionsStore.tree.length > 0);

	function newRequestInSelected() {
		const sel = collectionsStore.selected;
		const parentId = sel?.kind === 'folder' ? sel.id : null;
		collectionsStore.newRequest(parentId);
	}
</script>

<div class="flex h-full flex-col bg-panel">
	<div class="flex items-center gap-1 border-b border-edge px-2 py-2">
		<span class="flex-1 text-xs font-semibold uppercase tracking-wider text-muted">Collections</span
		>
		<button
			class="rounded-md px-1.5 py-1 text-xs text-muted hover:bg-panel2 hover:text-ink"
			title="New request"
			onclick={newRequestInSelected}
		>
			+
		</button>
		<button
			class="rounded-md px-1.5 py-1 text-xs text-muted hover:bg-panel2 hover:text-ink"
			title="New folder"
			onclick={() => collectionsStore.createFolder(null)}
		>
			▸
		</button>
	</div>

	<div class="min-h-0 flex-1 overflow-auto px-1 py-1">
		{#if !collectionsStore.loaded}
			<p class="px-2 py-1 text-xs text-muted">Loading…</p>
		{:else if hasItems}
			<CollectionTree nodes={collectionsStore.tree} />
		{:else}
			<div class="px-3 py-4 text-center">
				<p class="text-xs text-muted">No collections yet</p>
				<p class="mt-1 text-[11px] text-muted/60">Create a folder or add a request</p>
			</div>
		{/if}
	</div>
</div>
