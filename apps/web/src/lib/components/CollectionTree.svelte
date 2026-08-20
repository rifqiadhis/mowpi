<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { collectionsStore, type CollectionTreeNode } from '$lib/collections.svelte';
	import CollectionTree from './CollectionTree.svelte';

	let {
		nodes,
		depth = 0
	}: {
		nodes: CollectionTreeNode[];
		depth?: number;
	} = $props();

	let renaming = $state<string | null>(null);
	let renameValue = $state('');
	let dragId = $state<string | null>(null);
	let dragOver = $state<string | null>(null);
	const openFolders = new SvelteSet<string>();

	function toggleFolder(id: string) {
		if (openFolders.has(id)) openFolders.delete(id);
		else openFolders.add(id);
	}

	function startRename(id: string, name: string) {
		renaming = id;
		renameValue = name;
	}

	async function commitRename(id: string) {
		if (renameValue.trim()) {
			await collectionsStore.rename(id, renameValue.trim());
		}
		renaming = null;
	}

	function handleDragStart(e: DragEvent, id: string) {
		dragId = id;
		e.dataTransfer!.effectAllowed = 'move';
	}

	function endDrag() {
		dragId = null;
		dragOver = null;
	}

	function handleDrop(e: DragEvent, targetId: string | null) {
		e.preventDefault();
		if (dragId && dragId !== targetId) {
			collectionsStore.move(dragId, targetId);
		}
		endDrag();
	}

	const rowClass = (id: string, isSelected: boolean) =>
		`group flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-xs transition-colors ${
			isSelected
				? 'bg-panel2 text-ink'
				: dragOver === id
					? 'bg-accent/20 text-ink'
					: 'text-muted hover:bg-panel hover:text-ink'
		}`;

	function focusInput(el: HTMLInputElement) {
		el.focus();
	}
</script>

{#each nodes as node (node.id)}
	<div
		draggable
		role="button"
		tabindex="0"
		ondragstart={(e) => handleDragStart(e, node.id)}
		ondragend={endDrag}
	>
		{#if node.kind === 'folder'}
			<div
				class={rowClass(node.id, collectionsStore.selectedId === node.id)}
				role="button"
				tabindex="0"
				ondragover={(e) => {
					e.preventDefault();
					dragOver = node.id;
				}}
				ondragleave={() => {
					if (dragOver === node.id) dragOver = null;
				}}
				ondrop={(e) => handleDrop(e, node.id)}
			>
				<button class="shrink-0" onclick={() => toggleFolder(node.id)} aria-label="Toggle folder">
					<span class="w-3 text-muted">{openFolders.has(node.id) ? '▾' : '▸'}</span>
				</button>
				<svg
					class="shrink-0 text-put"
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="currentColor"
				>
					<path
						d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"
					/>
				</svg>
				{#if renaming === node.id}
					<input
						class="w-full rounded bg-panel2 px-1 py-0.5 font-mono text-xs outline-none"
						use:focusInput
						value={renameValue}
						oninput={(e) => (renameValue = e.currentTarget.value)}
						onkeydown={(e) => {
							if (e.key === 'Enter') commitRename(node.id);
							if (e.key === 'Escape') renaming = null;
						}}
						onblur={() => commitRename(node.id)}
					/>
				{:else}
					<button
						class="flex-1 cursor-pointer truncate text-left"
						ondblclick={() => startRename(node.id, node.name)}
						onclick={() => collectionsStore.select(node.id)}
					>
						{node.name}
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink"
						title="Rename"
						aria-label="Rename"
						onclick={() => startRename(node.id, node.name)}
					>
						✎
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink"
						title="Duplicate"
						aria-label="Duplicate"
						onclick={() => collectionsStore.duplicate(node.id)}
					>
						⧉
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-delete"
						title="Delete"
						aria-label="Delete"
						onclick={() => collectionsStore.remove(node.id)}
					>
						✕
					</button>
				{/if}
			</div>
			{#if openFolders.has(node.id)}
				<div class="ml-3 border-l border-edge pl-1.5">
					<CollectionTree nodes={node.children} depth={depth + 1} />
					<button
						class="ml-1 rounded px-1.5 py-0.5 text-xs text-muted hover:text-ink"
						onclick={() => collectionsStore.createFolder(node.id)}
					>
						+ New folder
					</button>
				</div>
			{/if}
		{:else}
			<div
				class={rowClass(node.id, collectionsStore.selectedId === node.id)}
				role="button"
				tabindex="0"
				ondragover={(e) => {
					e.preventDefault();
					dragOver = node.id;
				}}
				ondragleave={() => {
					if (dragOver === node.id) dragOver = null;
				}}
				ondrop={(e) => handleDrop(e, node.parentId)}
			>
				<span class="w-3"></span>
				<svg
					class="shrink-0 text-accent"
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z" />
					<path d="M8 7v10" />
				</svg>
				{#if renaming === node.id}
					<input
						class="w-full rounded bg-panel2 px-1 py-0.5 font-mono text-xs outline-none"
						use:focusInput
						value={renameValue}
						oninput={(e) => (renameValue = e.currentTarget.value)}
						onkeydown={(e) => {
							if (e.key === 'Enter') commitRename(node.id);
							if (e.key === 'Escape') renaming = null;
						}}
						onblur={() => commitRename(node.id)}
					/>
				{:else}
					<button
						class="flex-1 cursor-pointer truncate text-left"
						ondblclick={() => startRename(node.id, node.name)}
						onclick={() => collectionsStore.loadIntoBuilder(node.id)}
					>
						{node.name}
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink"
						title="Rename"
						aria-label="Rename"
						onclick={() => startRename(node.id, node.name)}
					>
						✎
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink"
						title="Duplicate"
						aria-label="Duplicate"
						onclick={() => collectionsStore.duplicate(node.id)}
					>
						⧉
					</button>
					<button
						class="shrink-0 text-muted/70 opacity-0 transition-opacity group-hover:opacity-100 hover:text-delete"
						title="Delete"
						aria-label="Delete"
						onclick={() => collectionsStore.remove(node.id)}
					>
						✕
					</button>
				{/if}
			</div>
		{/if}
	</div>
{/each}
