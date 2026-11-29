<script lang="ts">
	import type { ConversationToolPart } from '~db/schemas';
	import {
		CheckSvg,
		ChevronRightSvg,
		ExclamationCircleSvg,
		LoadingSpinnerSvg,
		ToolSvg,
	} from '~ui/lib/assets';
	import { describeInvestigationTool } from '../lib/describe-investigation-tool';
	import { getInvestigationTool } from '../lib/get-investigation-tool';
	import InvestigationToolDetails from './investigation-tool-details.svelte';

	interface Props {
		part: ConversationToolPart;
		compact?: boolean;
	}

	let { part, compact = false }: Props = $props();

	let expanded = $state(false);

	const tool = $derived(getInvestigationTool(part));
	const activity = $derived(describeInvestigationTool(tool));
	const count = $derived(tool.tool === 'glob' ? tool.metadata.count : tool.metadata.matches);
</script>

<details
	class="group/tool min-w-0"
	ontoggle={(event) => {
		expanded = event.currentTarget.open;
	}}
>
	<summary class={[
		'block cursor-pointer rounded-md py-1 text-xs text-foreground-lighter hover:text-foreground-light',
		compact && 'px-2',
	]}>
		<span class="flex items-start gap-2.5">
			{#if tool.running}
				<LoadingSpinnerSvg class="mt-0.5 size-3.5 shrink-0" />
			{:else if tool.status === 'error'}
				<ExclamationCircleSvg class="mt-0.5 size-3.5 shrink-0 text-error" />
			{:else if tool.status === 'completed'}
				<CheckSvg class="mt-0.5 size-3.5 shrink-0" />
			{:else}
				<ToolSvg class="mt-0.5 size-3.5 shrink-0" />
			{/if}
			<span
				class={['min-w-0 wrap-break-word leading-5', tool.status === 'error' && 'text-error']}
				title={tool.kind === 'file' || tool.kind === 'patch' ? tool.subject : undefined}
			>
				{activity.title}
				{#if compact && tool.kind === 'search'}
					<span class="ml-1 text-foreground-light">{tool.subject}</span>
				{/if}
			</span>
			{#if tool.kind === 'search' && typeof count === 'number'}
				<span class="shrink-0 text-foreground-lighter">
					{count} {tool.tool === 'glob' ? 'files' : 'matches'}
				</span>
			{/if}
			<ChevronRightSvg class="mt-1 size-3 shrink-0 transition-transform group-open/tool:rotate-90" />
		</span>
	</summary>

	{#if expanded}
		<div class={[
			'ml-1.5 mt-1 space-y-3 border-l border-border-default pb-2 pl-4',
			compact && 'ml-3.5',
		]}>
			<InvestigationToolDetails {tool} />
		</div>
	{/if}
</details>
