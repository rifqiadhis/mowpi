<script lang="ts">
	import type { KeyValue } from '$lib/request';

	let {
		rows,
		keyPlaceholder = 'Key',
		valuePlaceholder = 'Value',
		onchange = () => {}
	}: {
		rows: KeyValue[];
		keyPlaceholder?: string;
		valuePlaceholder?: string;
		onchange?: () => void;
	} = $props();

	function add() {
		rows.push({ key: '', value: '', enabled: true });
		onchange();
	}

	function remove(index: number) {
		rows.splice(index, 1);
		onchange();
	}
</script>

<div class="flex flex-col gap-1">
	<div
		class="grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted"
	>
		<span></span>
		<span>Key</span>
		<span>Value</span>
		<span></span>
	</div>
	{#each rows as row, i (i)}
		<div
			class="grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-1 rounded-md px-2 transition-colors hover:bg-panel"
		>
			<input
				type="checkbox"
				checked={row.enabled}
				onchange={(e) => {
					row.enabled = e.currentTarget.checked;
					onchange();
				}}
				class="size-3.5 cursor-pointer rounded accent-accent"
			/>
			<input
				class="w-full bg-transparent px-1 py-1 font-mono text-xs outline-none placeholder:text-muted/60 focus:bg-panel2 focus:rounded"
				placeholder={keyPlaceholder}
				value={row.key}
				oninput={(e) => {
					row.key = e.currentTarget.value;
					onchange();
				}}
			/>
			<input
				class="w-full bg-transparent px-1 py-1 font-mono text-xs outline-none placeholder:text-muted/60 focus:bg-panel2 focus:rounded"
				placeholder={valuePlaceholder}
				value={row.value}
				oninput={(e) => {
					row.value = e.currentTarget.value;
					onchange();
				}}
			/>
			<button
				class="text-muted/50 transition-colors hover:text-delete"
				aria-label="Remove row"
				onclick={() => remove(i)}
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				>
					<path d="M6 6l12 12M18 6L6 18" />
				</svg>
			</button>
		</div>
	{/each}
	<button
		class="mt-1 self-start rounded-md border border-edge px-2 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-ink"
		onclick={add}
	>
		+ Add
	</button>
</div>
