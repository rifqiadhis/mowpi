<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { collectionsStore } from '$lib/collections.svelte';
	import type { CollectionTreeNode } from '$lib/collections.svelte';
	import FolderPicker from './FolderPicker.svelte';

	let {
		nodes,
		selected,
		onPick
	}: {
		nodes: CollectionTreeNode[];
		selected: string | null;
		onPick: (id: string) => void;
	} = $props();

	const openFolders = new SvelteSet<string>();

	function isFolder(id: string): boolean {
		return collectionsStore.collections.some((c) => c.id === id);
	}
</script>

{#each nodes as node (node.id)}
	{#if isFolder(node.id)}
		<div class="select-none">
			<div class="flex items-center gap-1 rounded px-1 py-0.5 text-xs hover:bg-panel">
				<button
					class="shrink-0 text-muted"
					aria-label="Toggle folder"
					onclick={() => {
						if (openFolders.has(node.id)) openFolders.delete(node.id);
						else openFolders.add(node.id);
					}}
				>
					{openFolders.has(node.id) ? '▾' : '▸'}
				</button>
				<button
					class={`flex-1 rounded px-1 py-0.5 text-left ${selected === node.id ? 'bg-accent text-white' : 'text-ink'}`}
					onclick={() => onPick(node.id)}
				>
					{node.name}
				</button>
			</div>
			{#if openFolders.has(node.id)}
				<div class="ml-3 border-l border-edge pl-1.5">
					<FolderPicker nodes={node.children} {selected} {onPick} />
				</div>
			{/if}
		</div>
	{/if}
{/each}
