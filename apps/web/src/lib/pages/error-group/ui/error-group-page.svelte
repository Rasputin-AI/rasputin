<script lang="ts">
	import { getErrorGroupListRemoval } from '$lib/pages/error-groups/lib/error-group-list-removal';
	import { user } from '$lib/shared/stores';
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';
	import { createErrorGroupPage } from '../lib/create-error-group-page.svelte';
	import ErrorGroupDetail from './error-group-detail.svelte';

	interface Props {
		projectId: string;
		errorGroupId: string;
		environment: Environment;
	}

	let { projectId, errorGroupId, environment }: Props = $props();

	const detail = createErrorGroupPage(
		() => ({ projectId, errorGroupId, environment }),
		() => $user?.organization?.id,
		getErrorGroupListRemoval(),
	);

	const headTitle = $derived(
		detail.group?.headline ?? (detail.loading ? 'Loading error' : 'Error'),
	);

	const headDescription = $derived(
		detail.group
			? WEB_APP_PAGE_HEAD.errorGroup.description
			: WEB_APP_PAGE_HEAD.errorGroupLoading.description,
	);
</script>

<Head title={headTitle} description={headDescription} />

{#if detail.loading}
	<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
		<LoadingSpinnerSvg />
		<span>Loading error…</span>
	</div>
{:else if detail.errorMessage}
	<p class="py-10 text-center text-sm text-error">{detail.errorMessage}</p>
{:else if detail.group}
	<ErrorGroupDetail
		group={detail.group}
		launching={detail.launching}
		resolveFeedback={detail.resolveFeedback}
		onLaunchInvestigation={detail.onLaunchInvestigation}
		onManualResolveSuccess={detail.onManualResolveSuccess}
		onPendingResolutionSuccess={detail.onPendingResolutionSuccess}
		onMarkAsNoiseSuccess={detail.onManualResolveSuccess}
	/>
{/if}
