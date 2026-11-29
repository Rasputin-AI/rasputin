<script lang="ts">
	import type { ConversationToolPart } from '~db/schemas';
	import {
		CheckSvg,
		ChevronRightSvg,
		ExclamationCircleSvg,
		LoadingSpinnerSvg,
	} from '~ui/lib/assets';
	import { getInvestigationTool } from '../lib/get-investigation-tool';
	import InvestigationToolCall from './investigation-tool-call.svelte';

	interface Props {
		parts: ConversationToolPart[];
	}

	let { parts }: Props = $props();

	let expanded = $state(false);

	const tools = $derived(parts.map(getInvestigationTool));
	const current = $derived(tools.findLast((tool) => tool.running));
	const failed = $derived(tools.some((tool) => tool.status === 'error'));
	const folders = $derived(
		tools.filter(
			(tool) => tool.kind === 'file' && (tool.display.type === 'directory' || tool.tool === 'list'),
		).length,
	);
	const files = $derived(tools.filter((tool) => tool.kind === 'file').length - folders);
	const searches = $derived(tools.filter((tool) => tool.kind === 'search').length);
	const summary = $derived(
		[
			files && `${files} ${files === 1 ? 'file' : 'files'}`,
			folders && `${folders} ${folders === 1 ? 'folder' : 'folders'}`,
			searches && `${searches} ${searches === 1 ? 'search' : 'searches'}`,
		]
			.filter(Boolean)
			.join(' · '),
	);
</script>

<details
	class="group/exploration"
	ontoggle={(event) => {
		expanded = event.currentTarget.open;
	}}
>
	<summary class="flex cursor-pointer items-center gap-2.5 rounded-md py-1 text-xs text-foreground-lighter hover:text-foreground-light">
		{#if current}
			<LoadingSpinnerSvg class="size-3.5 shrink-0" />
		{:else if failed}
			<ExclamationCircleSvg class="size-3.5 shrink-0 text-error" />
		{:else}
			<CheckSvg class="size-3.5 shrink-0" />
		{/if}
		<span>{current ? 'Exploring' : 'Explored'} {summary}</span>
		{#if failed}
			<span class="text-error">Some actions failed</span>
		{/if}
		<ChevronRightSvg class="size-3 shrink-0 transition-transform group-open/exploration:rotate-90" />
	</summary>
	{#if expanded}
		<div class="ml-1.5 mt-1 space-y-1 border-l border-border-default pl-4">
			{#each parts as part, index (part.id ?? index)}
				<InvestigationToolCall {part} compact />
			{/each}
		</div>
	{:else if current}
		<p class="ml-6 truncate text-xs text-foreground-lighter">{current.label}: {current.subject}</p>
	{/if}
</details>
