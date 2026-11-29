<script lang="ts">
	import { organizationUsage } from '$lib/shared/stores';
	import type { ExecutionTypeDetail, FunctionListRange, FunctionListSort } from '~core/data-types';
	import { Dropdown, TabPanel, Tabs } from '~ui/lib/components';
	import { FUNCTION_RANGE_OPTIONS } from '../../functions/lib/function-range-options';
	import { cancelExecutionRecordingSession } from '../lib';
	import { recordingRetentionDays } from '../lib/recording-retention-days';
	import { watchExecutionRecordings } from '../lib/watch-execution-recordings';
	import ExecutionRecordingList from './execution-recording-list.svelte';
	import ExecutionSessionCard from './execution-session-card.svelte';
	import ExecutionTypeFunctions from './execution-type-functions.svelte';
	import ExecutionTypeHeader from './execution-type-header.svelte';
	import ExecutionTypeOverview from './execution-type-overview.svelte';
	import { type ExecutionTypeTab, executionTypeTabs } from './execution-type-tabs';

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
	let activeTab = $state<ExecutionTypeTab>('overview');
	let range = $state<FunctionListRange>('30d');
	let sort = $state<FunctionListSort>('average');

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
	const tabs = $derived(executionTypeTabs(retentionDays));

	const sortOptions: { value: FunctionListSort; label: string }[] = [
		{ value: 'average', label: 'Highest average' },
		{ value: 'calls', label: 'Most calls' },
	];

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

<div class="flex min-w-0 flex-col">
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

	<Tabs
		value={activeTab}
		{tabs}
		variant="underline"
		ariaLabel="Execution views"
		onChange={(value: ExecutionTypeTab) => (activeTab = value)}
	/>

	{#if activeTab !== 'recordings'}
		<div class="flex flex-wrap items-end gap-3 pt-5">
			<div class="w-40">
				<Dropdown sm label="Time range" options={FUNCTION_RANGE_OPTIONS} bind:value={range} />
			</div>
			{#if activeTab === 'functions'}
				<div class="w-44">
					<Dropdown sm label="Sort by" options={sortOptions} bind:value={sort} />
				</div>
			{/if}
		</div>
	{/if}

	<TabPanel class={activeTab === 'recordings' ? 'pt-5' : 'pt-4'} active={activeTab === 'overview'}>
		<ExecutionTypeOverview {projectId} {detail} {range} to={windowTo} />
	</TabPanel>

	<TabPanel class="pt-4" active={activeTab === 'functions'}>
		<ExecutionTypeFunctions {projectId} {detail} {range} {sort} to={windowTo} />
	</TabPanel>

	<TabPanel class="pt-5" active={activeTab === 'recordings'}>
		<ExecutionRecordingList
			{projectId}
			executionTypeId={detail.id}
			listKey={recordingsListKey}
			liveStamp={session?.received_count ?? 0}
			{onOpenRecording}
		/>
	</TabPanel>
</div>
