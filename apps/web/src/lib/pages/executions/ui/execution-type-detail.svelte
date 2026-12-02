<script lang="ts">
	import { organizationUsage } from '$lib/shared/stores';
	import type { ExecutionTypeDetail, FunctionListRange } from '~core/data-types';
	import { Dropdown } from '~ui/lib/components';
	import { FUNCTION_RANGE_OPTIONS } from '../../functions/lib/function-range-options';
	import { cancelExecutionRecordingSession } from '../lib';
	import { recordingRetentionDays } from '../lib/recording-retention-days';
	import { watchExecutionRecordings } from '../lib/watch-execution-recordings';
	import ExecutionRecordingList from './execution-recording-list.svelte';
	import ExecutionSessionCard from './execution-session-card.svelte';
	import ExecutionTypeFunctions from './execution-type-functions.svelte';
	import ExecutionTypeHeader from './execution-type-header.svelte';
	import ExecutionTypeOverview from './execution-type-overview.svelte';

	interface Props {
		projectId: string;
		detail: ExecutionTypeDetail;
		quotaExhausted?: boolean;
		onCapture: () => void;
		onRefresh: () => void;
		onSessionSeen: () => void;
		onOpenRecording: (id: string) => void;
	}

	let {
		projectId,
		detail,
		quotaExhausted = false,
		onCapture,
		onRefresh,
		onSessionSeen,
		onOpenRecording,
	}: Props = $props();

	let cancelling = $state(false);
	let cancelledSessionId = $state<string | null>(null);
	let range = $state<FunctionListRange>('30d');

	const windowTo = $derived.by(() => {
		void range;
		return new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
	});

	const session = $derived(detail.session);

	const capturing = $derived(
		session != null && session.status === 'active' && session.id !== cancelledSessionId,
	);

	const recordingsListKey = $derived(`${detail.environment}:${detail.execution_key}`);
	const retentionDays = $derived(recordingRetentionDays($organizationUsage.data));

	const cancel = async () => {
		if (session?.status !== 'active') return;
		cancelling = true;
		try {
			await cancelExecutionRecordingSession({ projectId, sessionId: session.id });
			cancelledSessionId = session.id;
		} finally {
			cancelling = false;
		}
	};

	$effect(() => {
		const executionKey = detail.execution_key;
		const environment = detail.environment;
		return watchExecutionRecordings(projectId, (event) => {
			if (event.execution_key !== executionKey || event.environment !== environment) return;
			if (event.kind === 'session_seen') {
				onSessionSeen();
				return;
			}
			onRefresh();
		});
	});
</script>

<div class="min-w-0">
	<div class="w-full max-w-360 space-y-6 px-6 pt-6 pb-8">
		<ExecutionTypeHeader {detail} {capturing} {quotaExhausted} {onCapture} />

		{#if capturing && session}
			<ExecutionSessionCard
				seenBySdk={session.seen_by_sdk}
				receivedCount={session.received_count}
				requestedCount={session.requested_count}
				expiresAt={session.expires_at}
				{cancelling}
				onCancel={() => void cancel()}
			/>
		{/if}

		<div class="w-56">
			<Dropdown sm prefix="Time range" options={FUNCTION_RANGE_OPTIONS} bind:value={range} />
		</div>

		<ExecutionTypeOverview {projectId} {detail} {range} to={windowTo} />

		<ExecutionRecordingList
			{projectId}
			executionTypeId={detail.id}
			listKey={recordingsListKey}
			{retentionDays}
			liveStamp={session?.received_count ?? 0}
			{onOpenRecording}
		/>
	</div>

	<ExecutionTypeFunctions {projectId} {detail} />
</div>
