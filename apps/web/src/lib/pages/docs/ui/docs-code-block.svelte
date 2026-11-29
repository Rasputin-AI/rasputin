<script lang="ts">
	import { highlightCode } from '$lib/shared/highlight-code';
	import '$lib/shared/syntax-highlight.css';
	import { CheckSvg, CopySvg } from '~ui/lib/assets';

	interface Props {
		code: string;
		language: string;
		copyLabel: string;
		class?: string;
	}

	let { code, language, copyLabel, class: className = '' }: Props = $props();
	let copied = $state<boolean>(false);
	let resetTimeout: number | undefined;

	const highlightedCode = $derived(highlightCode(code, language));

	const copyCode = async () => {
		await navigator.clipboard.writeText(code);
		copied = true;

		if (resetTimeout) window.clearTimeout(resetTimeout);
		resetTimeout = window.setTimeout(() => (copied = false), 2_000);
	};
</script>

<div class="relative overflow-hidden rounded-md border border-border-default bg-background-alternative {className}">
	<button
		type="button"
		class="absolute top-2 right-2 cursor-pointer rounded-sm p-1 text-foreground-lighter hover:bg-background-default hover:text-foreground-default"
		onclick={copyCode}
		aria-label={copyLabel}
		title={copyLabel}
	>
		{#if copied}
			<CheckSvg class="size-4" />
		{:else}
			<CopySvg class="size-4" />
		{/if}
	</button>
	<pre class="syntax-highlight m-0 overflow-x-auto px-4 py-3 pr-12 font-mono text-xs leading-relaxed"><code class="hljs">{@html highlightedCode}</code></pre>
</div>

<p class="sr-only" aria-live="polite">{copied ? `${copyLabel.replace('Copy ', '')} copied.` : ''}</p>
