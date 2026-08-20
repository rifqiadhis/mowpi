<script lang="ts">
	import { loadMonaco } from '$lib/monaco';

	let {
		value,
		language = 'json',
		onChange
	}: {
		value: string;
		language?: string;
		onChange: (v: string) => void;
	} = $props();

	let container: HTMLDivElement;
	let editor: import('monaco-editor').editor.IStandaloneCodeEditor | undefined;

	$effect(() => {
		if (!container) return;
		let disposed = false;
		let model: import('monaco-editor').editor.ITextModel;

		loadMonaco().then((monaco) => {
			if (disposed) return;
			model = monaco.editor.createModel(value, language);
			editor = monaco.editor.create(container, {
				model,
				theme: 'vs-dark',
				minimap: { enabled: false },
				fontFamily: 'ui-monospace, monospace',
				fontSize: 13,
				lineNumbers: 'on',
				scrollBeyondLastLine: false,
				automaticLayout: true
			});
			editor.onDidChangeModelContent(() => onChange(editor!.getValue()));
		});

		return () => {
			disposed = true;
			editor?.dispose();
			model?.dispose();
		};
	});
</script>

<div bind:this={container} class="h-full min-h-40 w-full"></div>
