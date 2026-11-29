<script lang="ts">
	import type { ConversationMessageSchema } from '~db/schemas';
	import { ChevronRightSvg } from '~ui/lib/assets';
	import { hasInvestigationText } from '../lib/group-investigation-messages';
	import InvestigationMarkdown from './investigation-markdown.svelte';
	import InvestigationToolCall from './investigation-tool-call.svelte';

	interface Props {
		message: ConversationMessageSchema;
	}

	let { message }: Props = $props();

	const user = $derived(message.role === 'user');
	const parts = $derived(
		message.content.parts.filter((part) => part.type === 'tool' || hasInvestigationText(part)),
	);
	const errorMessage = $derived(
		message.error?.name === 'MessageAbortedError'
			? 'Agent stopped.'
			: (message.error?.message ?? message.error?.name),
	);
</script>

{#if parts.length > 0 || message.error}
	<article
		class={user ? 'ml-auto w-fit max-w-[85%] rounded-2xl bg-background-alternative px-4 py-3' : 'space-y-3'}
		aria-label={user ? 'Your message' : 'Agent response'}
	>
		<div class="space-y-3">
			{#each parts as part, index (part.id ?? index)}
				{#if part.type === 'tool'}
					<InvestigationToolCall {part} />
				{:else if part.type === 'reasoning' && typeof part.text === 'string'}
					<details class="group/reasoning text-xs text-foreground-lighter">
						<summary class="flex cursor-pointer items-center gap-2 py-1 hover:text-foreground-light">
							Reasoning
							<ChevronRightSvg class="size-3 transition-transform group-open/reasoning:rotate-90" />
						</summary>
						<div class="mt-2 border-l border-border-default pl-4">
							<InvestigationMarkdown text={part.text} size="xs" />
						</div>
					</details>
				{:else if part.type === 'text'}
					{#if user}
						<p class="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground-default">
							{part.text}
						</p>
					{:else}
						<InvestigationMarkdown text={part.text} />
					{/if}
				{/if}
			{/each}
		</div>

		{#if errorMessage}
			<p class="mt-3 text-sm text-error">{errorMessage}</p>
		{/if}
	</article>
{/if}
