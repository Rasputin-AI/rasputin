<script lang="ts">
	import { createTypingPlaceholder } from '../lib';

	type Props = {
		placeholders: string[];
		visible: boolean;
		insetClass: string;
		textClass: string;
	};

	let { placeholders, visible, insetClass, textClass }: Props = $props();

	let typedText = $state('');
	// Stabilize against inline `placeholders={[...]}` recreating the array each render.
	const placeholdersKey = $derived(placeholders.join('\0'));

	$effect(() => {
		if (!placeholdersKey) {
			typedText = '';
			return;
		}
		return createTypingPlaceholder(placeholdersKey.split('\0'), (next) => {
			typedText = next;
		});
	});
</script>

{#if visible}
	<span
		class={[
			'pointer-events-none absolute inset-y-0 z-1 flex items-center font-sans text-foreground-muted',
			insetClass,
			textClass,
		].join(' ')}
		aria-hidden="true"
	>
		{typedText}<span class="typing-placeholder-caret"></span>
	</span>
{/if}
