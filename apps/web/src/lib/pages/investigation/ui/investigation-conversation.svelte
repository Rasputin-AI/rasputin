<script lang="ts">
	import type { InvestigationDetailSchema } from '~core/data-types';
	import type { InvestigationChanges } from '../lib/investigation-changes.svelte';
	import type { InvestigationConversation } from '../lib/investigation-conversation.svelte';
	import type { InvestigationPullRequest } from '../lib/investigation-pull-request.svelte';
	import { isInitialInvestigation } from '../lib/is-initial-investigation';
	import InvestigationChangesPanel from './investigation-changes.svelte';
	import InvestigationComposer from './investigation-composer.svelte';
	import InvestigationTimeline from './investigation-timeline.svelte';

	interface Props {
		investigation: InvestigationDetailSchema;
		conversation: InvestigationConversation;
		changes: InvestigationChanges;
		pullRequest: InvestigationPullRequest;
		active: boolean;
	}

	let { investigation, conversation, changes, pullRequest, active }: Props = $props();

	let changesOpen = $state(false);
	let timeline = $state<{
		scrollToLatest: () => Promise<void>;
		scrollToMessage: (messageId: string) => void;
	}>();

	const initialRun = $derived(isInitialInvestigation(investigation));
	const resolved = $derived(investigation.error_group.resolution_state === 'resolved');
	const working = $derived(!!conversation.session && conversation.session.status.type !== 'idle');
</script>

<div class="relative flex min-h-0 flex-1 overflow-hidden">
	<section class="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Investigation conversation">
		<InvestigationTimeline bind:this={timeline} {investigation} {conversation} />
		<InvestigationComposer
			{conversation}
			{changes}
			{pullRequest}
			{initialRun}
			{resolved}
			{changesOpen}
			onToggleChanges={() => {
				changesOpen = !changesOpen;
			}}
			onSent={() => void timeline?.scrollToLatest()}
		/>
	</section>

	<InvestigationChangesPanel
		open={active && changesOpen}
		{changes}
		{working}
		onClose={() => {
			changesOpen = false;
		}}
	/>
</div>
