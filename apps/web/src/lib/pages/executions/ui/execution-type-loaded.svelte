<script lang="ts">
	import { recordingQuotaExhausted } from '$lib/shared/billing';
	import { organizationUsage, user } from '$lib/shared/stores';
	import type {
		CreateExecutionRecordingSessionPayload,
		ExecutionTypeDetail,
	} from '~core/data-types';
	import { modals } from '~ui/lib/modals';
	import { toastRecordingQuotaExhausted } from '../lib/toast-recording-quota';
	import CaptureSessionModal from './capture-session-modal.svelte';
	import ExecutionRecordingReplay from './execution-recording-replay.svelte';
	import ExecutionTypeDetailView from './execution-type-detail.svelte';

	interface Props {
		projectId: string;
		detail: ExecutionTypeDetail;
		onRefresh: () => void;
		onSessionSeen: () => void;
		onCreated: (session: CreateExecutionRecordingSessionPayload) => void;
	}

	let { projectId, detail, onRefresh, onSessionSeen, onCreated }: Props = $props();

	let replayRecordingId = $state<string | null>(null);

	const quotaExhausted = $derived(recordingQuotaExhausted($organizationUsage.data));

	const openCapture = () => {
		if (quotaExhausted) {
			toastRecordingQuotaExhausted($user?.organization?.id);
			return;
		}

		modals.show({
			title: 'Capture recordings',
			component: CaptureSessionModal,
			componentProps: {
				projectId,
				environment: detail.environment,
				executionKey: detail.execution_key,
				onCreated,
			},
		});
	};
</script>

<ExecutionTypeDetailView
	{projectId}
	{detail}
	{quotaExhausted}
	onCapture={openCapture}
	{onRefresh}
	{onSessionSeen}
	onOpenRecording={(id) => (replayRecordingId = id)}
/>

{#if replayRecordingId}
	<ExecutionRecordingReplay
		{projectId}
		recordingId={replayRecordingId}
		onClose={() => (replayRecordingId = null)}
	/>
{/if}
