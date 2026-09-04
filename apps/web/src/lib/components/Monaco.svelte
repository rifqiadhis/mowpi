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
	let model = $state.raw<import('monaco-editor').editor.ITextModel | undefined>();
	let monacoApi = $state.raw<typeof import('monaco-editor') | undefined>();
	let applyingExternalValue = false;

	$effect(() => {
		if (!container) return;
		let disposed = false;

		loadMonaco().then((monaco) => {
			if (disposed) return;
			monacoApi = monaco;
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
			editor.onDidChangeModelContent(() => {
				if (!applyingExternalValue) onChange(editor!.getValue());
			});
		});

		return () => {
			disposed = true;
			editor?.dispose();
			model?.dispose();
			editor = undefined;
			model = undefined;
			monacoApi = undefined;
		};
	});

	$effect(() => {
		if (!model || model.getValue() === value) return;
		applyingExternalValue = true;
		model.setValue(value);
		applyingExternalValue = false;
	});

	$effect(() => {
		if (monacoApi && model && model.getLanguageId() !== language) {
			monacoApi.editor.setModelLanguage(model, language);
		}
	});
</script>

<div bind:this={container} class="h-full min-h-40 w-full"></div>
