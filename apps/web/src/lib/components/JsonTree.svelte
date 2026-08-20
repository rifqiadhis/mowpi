<script lang="ts">
	import JsonTree from './JsonTree.svelte';

	type JsonPrimitive = string | number | boolean | null;
	type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

	let {
		value,
		label,
		depth = 0
	}: {
		value: JsonValue;
		label?: string;
		depth?: number;
	} = $props();

	const type = $derived.by(() => {
		if (value === null) return 'null';
		if (Array.isArray(value)) return 'array';
		return typeof value;
	});

	const isObject = $derived(type === 'object');
	const isArray = $derived(type === 'array');
	const isCollapsible = $derived(isObject || isArray);

	const entries = $derived(
		isCollapsible
			? (Object.entries(value as Record<string, JsonValue>).map(([k, v]) => ({
					key: k,
					value: v
				})) as {
					key: string;
					value: JsonValue;
				}[])
			: []
	);

	let open = $state(true);
	$effect(() => {
		if (depth >= 2) open = false;
	});

	const preview = $derived.by(() => {
		if (isArray) return `${entries.length} items`;
		if (isObject) return `${entries.length} keys`;
		return '';
	});

	const valueText = $derived.by(() => {
		if (type === 'string') return JSON.stringify(value as string);
		return String(value);
	});

	function typeColor(t: string): string {
		switch (t) {
			case 'string':
				return 'text-post';
			case 'number':
				return 'text-put';
			case 'boolean':
				return 'text-patch';
			case 'null':
				return 'text-muted';
			default:
				return 'text-ink';
		}
	}
</script>

<div class="font-mono text-xs leading-relaxed">
	{#if isCollapsible}
		<button
			class="flex cursor-pointer items-center gap-1 text-left hover:bg-panel/50"
			onclick={() => (open = !open)}
		>
			<span class="w-3 shrink-0 text-muted">{open ? '▾' : '▸'}</span>
			{#if label}
				<span class="text-put">{label}:</span>
			{/if}
			<span class="text-muted">{open ? '' : `{ ${preview} }`}</span>
		</button>
		{#if open}
			{#each entries as e, i (i)}
				<div style="padding-left: 1.25rem">
					<JsonTree value={e.value} label={isArray ? String(i) : e.key} depth={depth + 1} />
				</div>
			{/each}
		{/if}
	{:else}
		<div class="flex gap-1">
			{#if label}
				<span class="text-put">{label}:</span>
			{/if}
			<span class={typeColor(type)}>{valueText}</span>
		</div>
	{/if}
</div>
