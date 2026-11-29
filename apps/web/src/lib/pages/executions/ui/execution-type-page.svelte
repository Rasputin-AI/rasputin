<script lang="ts">
	import { page } from '$app/state';
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import type {
		CreateExecutionRecordingSessionPayload,
		ExecutionTypeDetail,
	} from '~core/data-types';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Head } from '~ui/lib/components';
	import { fetchExecutionType, formatExecutionTypeTitle } from '../lib';
	import { createdExecutionTypeSession } from '../lib/created-execution-type-session';
	import ExecutionTypeLoaded from './execution-type-loaded.svelte';

	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let detail = $state<ExecutionTypeDetail | null>(null);
	let sessionSeenPending = $state(false);

	const projectId = $derived(page.params.projectId);
	const executionTypeId = $derived(page.params.executionTypeId);

	$effect(() => {
		const id = projectId;
		const typeId = executionTypeId;

		if (!id || !typeId) {
			detail = null;
			errorMessage = 'Execution is required';
			loading = false;
			return;
		}

		let cancelled = false;
		loading = true;
		errorMessage = null;
		detail = null;
		sessionSeenPending = false;

		void fetchExecutionType(id, typeId)
			.then((payload) => {
				if (!cancelled) {
					detail = payload;
					errorMessage = null;
				}
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					detail = null;
					errorMessage = error instanceof Error ? error.message : 'Failed to load execution';
				}
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});

	const refreshDetail = () => {
		const id = projectId;
		const typeId = executionTypeId;
		if (!id || !typeId) return;
		void fetchExecutionType(id, typeId)
			.then((payload) => {
				if (id !== projectId || typeId !== executionTypeId) return;
				detail = payload;
				errorMessage = null;
			})
			.catch((error: unknown) => {
				if (id !== projectId || typeId !== executionTypeId) return;
				detail = null;
				errorMessage = error instanceof Error ? error.message : 'Failed to load execution';
			});
	};

	const applyCreatedSession = (created: CreateExecutionRecordingSessionPayload) => {
		if (!detail) return;
		detail.session = createdExecutionTypeSession(created, sessionSeenPending);
		sessionSeenPending = false;
	};

	const markSessionSeen = () => {
		if (detail?.session) {
			detail.session.seen_by_sdk = true;
			return;
		}
		sessionSeenPending = true;
	};

	const headTitle = $derived(
		detail ? formatExecutionTypeTitle(detail) : WEB_APP_PAGE_HEAD.executionTypeLoading.title,
	);
	const headDescription = $derived(
		detail
			? WEB_APP_PAGE_HEAD.executionType.description
			: WEB_APP_PAGE_HEAD.executionTypeLoading.description,
	);
</script>

<Head title={headTitle} description={headDescription} />

<div class="overflow-y-auto">
	<div class="mx-auto max-w-6xl px-8 py-12">
		{#if loading}
			<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				<span>Loading execution…</span>
			</div>
		{:else if errorMessage}
			<p class="py-10 text-center text-sm text-error">{errorMessage}</p>
		{:else if detail && projectId}
			<ExecutionTypeLoaded
				{projectId}
				{detail}
				onRefresh={refreshDetail}
				onSessionSeen={markSessionSeen}
				onCreated={applyCreatedSession}
			/>
		{/if}
	</div>
</div>
