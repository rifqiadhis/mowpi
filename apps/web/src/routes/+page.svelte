<script lang="ts">
	import { Splitpanes, Pane } from 'svelte-splitpanes';
	import RequestBuilder from '$lib/components/RequestBuilder.svelte';
	import ResponsePanel from '$lib/components/ResponsePanel.svelte';
</script>

<svelte:head>
	<title>Mowpi — API Client</title>
</svelte:head>

<div class="flex h-screen flex-col">
	<header class="flex items-center gap-2.5 border-b border-edge bg-panel px-4 py-2">
		<span class="text-sm font-bold tracking-wide">Mowpi</span>
		<span class="text-xs text-muted">API Client</span>
		<div class="flex-1"></div>
		<span class="rounded-md border border-edge px-2 py-0.5 font-mono text-[11px] text-muted">
			local
		</span>
	</header>

	<div class="min-h-0 flex-1">
		<Splitpanes class="h-full" horizontal>
			<Pane size={58} minSize={15}>
				<RequestBuilder />
			</Pane>
			<Pane size={42} minSize={15}>
				<ResponsePanel />
			</Pane>
		</Splitpanes>
	</div>
</div>
