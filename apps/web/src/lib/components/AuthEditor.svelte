<script lang="ts">
	import { requestState } from '$lib/store.svelte';

	const types = [
		{ value: 'none', label: 'No Auth' },
		{ value: 'bearer', label: 'Bearer Token' },
		{ value: 'basic', label: 'Basic Auth' },
		{ value: 'apiKey', label: 'API Key' }
	];

	function setType(type: string) {
		if (type === 'none') requestState.auth = { type: 'none' };
		else if (type === 'bearer') requestState.auth = { type: 'bearer', token: '' };
		else if (type === 'basic') requestState.auth = { type: 'basic', username: '', password: '' };
		else requestState.auth = { type: 'apiKey', key: '', value: '', in: 'header' };
	}

	const auth = $derived(requestState.auth);

	function patchAuth(patch: Partial<typeof requestState.auth>) {
		requestState.auth = { ...requestState.auth, ...patch } as typeof requestState.auth;
	}

	const inputClass =
		'rounded border border-edge bg-panel px-2 py-1 font-mono text-xs outline-none focus:border-accent';
	const labelClass = 'text-xs text-muted w-24 shrink-0';
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-center gap-1">
		{#each types as t (t.value)}
			<button
				class={`rounded px-2 py-1 text-xs ${auth.type === t.value ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}
				onclick={() => setType(t.value)}
			>
				{t.label}
			</button>
		{/each}
	</div>

	{#if auth.type === 'bearer'}
		<div class="flex items-center gap-2">
			<span class={labelClass}>Token</span>
			<input
				class={inputClass}
				placeholder="token"
				value={auth.token}
				oninput={(e) => patchAuth({ token: e.currentTarget.value })}
			/>
		</div>
	{:else if auth.type === 'basic'}
		<div class="flex items-center gap-2">
			<span class={labelClass}>Username</span>
			<input
				class={inputClass}
				placeholder="username"
				value={auth.username}
				oninput={(e) => patchAuth({ username: e.currentTarget.value })}
			/>
		</div>
		<div class="flex items-center gap-2">
			<span class={labelClass}>Password</span>
			<input
				class={inputClass}
				type="password"
				placeholder="password"
				value={auth.password}
				oninput={(e) => patchAuth({ password: e.currentTarget.value })}
			/>
		</div>
	{:else if auth.type === 'apiKey'}
		<div class="flex items-center gap-2">
			<span class={labelClass}>Key</span>
			<input
				class={inputClass}
				placeholder="key"
				value={auth.key}
				oninput={(e) => patchAuth({ key: e.currentTarget.value })}
			/>
		</div>
		<div class="flex items-center gap-2">
			<span class={labelClass}>Value</span>
			<input
				class={inputClass}
				placeholder="value"
				value={auth.value}
				oninput={(e) => patchAuth({ value: e.currentTarget.value })}
			/>
		</div>
		<div class="flex items-center gap-2">
			<span class={labelClass}>Add to</span>
			<select
				class={inputClass}
				value={auth.in}
				onchange={(e) => patchAuth({ in: e.currentTarget.value as 'header' | 'query' })}
			>
				<option value="header">Header</option>
				<option value="query">Query Params</option>
			</select>
		</div>
	{/if}
</div>
