<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { createInvestigationPage } from '../lib/investigation-page.svelte';
	import InvestigationConversation from './investigation-conversation.svelte';

	interface Props {
		projectId: string;
		errorGroupId: string;
		investigationId: string;
		active: boolean;
	}

	let { projectId, errorGroupId, investigationId, active }: Props = $props();

	let investigationPage = $state.raw<ReturnType<typeof createInvestigationPage>>();

	const investigation = $derived(investigationPage?.investigation);
	const loading = $derived(!investigationPage || investigationPage.loading);
	const error = $derived(investigationPage?.error);
	const conversation = $derived(investigationPage?.conversation);
	const changes = $derived(investigationPage?.changes);
	const pullRequest = $derived(investigationPage?.pullRequest);

	$effect(() => {
		const next = createInvestigationPage(investigationId, { projectId, errorGroupId });
		investigationPage = next;
		void next.load();

		return next.dispose;
	});
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
	{#if loading}
		<div class="mx-auto w-full max-w-3xl px-4 py-12">
			<p class="flex items-center gap-2 py-10 text-sm text-foreground-light" role="status">
				<LoadingSpinnerSvg class="size-4" />
				{investigation && !conversation?.state.ready
					? 'Preparing the investigation workspace…'
					: 'Loading investigation…'}
			</p>
		</div>
	{:else if error}
		<p class="py-10 text-center text-sm text-error" role="alert">{error}</p>
	{:else if investigation && conversation && changes && pullRequest}
		{#if !investigation.is_tip}
			<div class="mx-auto my-3 max-w-3xl rounded-md border border-warning-default/25 bg-warning-default/5 px-3.5 py-3 text-sm leading-body text-foreground-light">
				This is an earlier investigation for this error.
				<a
					class="font-medium text-foreground-default hover:underline"
					href={ROUTES.web.dashboard.projectErrorGroupInvestigation(projectId, errorGroupId, investigation.latest_investigation_id)}
				>
					View the latest investigation
				</a>
			</div>
		{/if}

		{#key investigation.id}
			<InvestigationConversation {investigation} {conversation} {changes} {pullRequest} {active} />
		{/key}
	{/if}
</div>
