<script lang="ts">
	import { page } from '$app/state';
	import { ROUTES, WEB_APP_PAGE_HEAD } from '~core/constants';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';
	import { createInvestigationPage } from '../lib/investigation-page.svelte';
	import InvestigationConversation from './investigation-conversation.svelte';

	let investigationPage = $state.raw<ReturnType<typeof createInvestigationPage> | null>(null);

	const investigationId = $derived(page.params.investigationId);
	const investigation = $derived(investigationPage?.investigation);
	const loading = $derived(!!investigationId && (!investigationPage || investigationPage.loading));
	const error = $derived(
		investigationId ? investigationPage?.error : 'Investigation ID is required',
	);
	const conversation = $derived(investigationPage?.conversation);
	const changes = $derived(investigationPage?.changes);
	const pullRequest = $derived(investigationPage?.pullRequest);
	const latestInvestigationHref = $derived(
		investigation
			? `${ROUTES.web.dashboard.investigations}/${investigation.latest_investigation_id}`
			: '',
	);

	$effect(() => {
		if (!investigationId) {
			investigationPage = null;
			return;
		}

		const next = createInvestigationPage(investigationId);
		investigationPage = next;
		void next.load();

		return next.dispose;
	});

	const headTitle = $derived(
		investigation?.error_group.headline ?? (loading ? 'Loading investigation' : 'Investigation'),
	);

	const headDescription = $derived(
		investigation
			? WEB_APP_PAGE_HEAD.investigation.description
			: WEB_APP_PAGE_HEAD.investigationLoading.description,
	);
</script>

<Head title={headTitle} description={headDescription} />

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
				<a class="font-medium text-foreground-default hover:underline" href={latestInvestigationHref}>
					View the latest investigation
				</a>
			</div>
		{/if}

		{#key investigation.id}
			<InvestigationConversation {investigation} {conversation} {changes} {pullRequest} />
		{/key}
	{/if}
</div>
