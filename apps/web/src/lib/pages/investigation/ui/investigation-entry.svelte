<script lang="ts">
	import type { InvestigationConversationEntry } from '../lib/group-investigation-messages';
	import InvestigationExploration from './investigation-exploration.svelte';
	import InvestigationMessage from './investigation-message.svelte';
	import InvestigationReport from './investigation-report.svelte';
	import InvestigationTasks from './investigation-tasks.svelte';
	import InvestigationToolCall from './investigation-tool-call.svelte';

	interface Props {
		entry: InvestigationConversationEntry;
		animate?: boolean;
	}

	let { entry, animate = false }: Props = $props();
</script>

{#if entry.type === 'message'}
	<InvestigationMessage message={entry.message} />
{:else if entry.type === 'report'}
	{#if entry.revision.content.report}
		<InvestigationReport result={entry.revision.content.report} {animate} />
	{/if}
{:else if entry.type === 'exploration'}
	<InvestigationExploration parts={entry.parts} />
{:else if entry.type === 'tasks'}
	<InvestigationTasks part={entry.part} />
{:else if entry.type === 'tool'}
	<InvestigationToolCall part={entry.part} />
{/if}
