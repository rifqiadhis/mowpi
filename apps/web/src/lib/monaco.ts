import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';

let promise: Promise<typeof import('monaco-editor')> | null = null;

export function loadMonaco() {
	if (!promise) {
		promise = (async () => {
			const monaco = await import('monaco-editor');
			(globalThis as { MonacoEnvironment?: { getWorker: () => Worker } }).MonacoEnvironment = {
				getWorker: () => new EditorWorker()
			};
			return monaco;
		})();
	}
	return promise;
}
