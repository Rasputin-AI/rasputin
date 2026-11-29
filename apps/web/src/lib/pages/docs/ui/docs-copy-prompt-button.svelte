<script lang="ts">
	import { CheckSvg, CopySvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';

	interface Props {
		prompt: string;
		label: string;
		copiedLabel: string;
		class?: string;
	}

	let { prompt, label, copiedLabel, class: className = '' }: Props = $props();
	let copied = $state(false);
	let resetTimeout: number | undefined;

	const copyPrompt = async () => {
		await navigator.clipboard.writeText(prompt);
		copied = true;

		if (resetTimeout) window.clearTimeout(resetTimeout);
		resetTimeout = window.setTimeout(() => (copied = false), 2_000);
	};
</script>

<span data-no-markdown class={className}>
	<Button sm primary onclick={copyPrompt}>
		{#snippet icon()}
			{#if copied}
				<CheckSvg />
			{:else}
				<CopySvg />
			{/if}
		{/snippet}
		{copied ? copiedLabel : label}
	</Button>

	<p class="sr-only" aria-live="polite">{copied ? `${copiedLabel}.` : ''}</p>
</span>
