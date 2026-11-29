<script lang="ts">
	import { highlightCode } from '$lib/shared/highlight-code';
	import { ModalLayout } from '~ui/lib/components';
	import '$lib/shared/syntax-highlight.css';

	interface Props {
		pretty: string;
		onClose: () => void;
	}

	let { pretty }: Props = $props();

	const html = $derived(highlightCode(pretty, 'json'));
</script>

<ModalLayout>
	<pre
		class="syntax-highlight m-0 overflow-x-auto rounded-md border border-border-default bg-background-alternative px-4 py-3"
	><code class="hljs block font-mono text-xs leading-relaxed">{@html html}</code></pre>
</ModalLayout>
