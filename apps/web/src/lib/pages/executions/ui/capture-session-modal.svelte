<script lang="ts">
	import {
		DEFAULT_EXECUTION_RECORDING_COUNT,
		DEFAULT_EXECUTION_RECORDING_DURATION_MS,
		MINUTE_MS,
	} from '~core/constants';
	import type { CreateExecutionRecordingSessionPayload } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { ModalFooterActions, ModalLayout } from '~ui/lib/components';
	import { createExecutionRecordingSession } from '../lib';
	import {
		type CaptureOverrideFieldErrors,
		emptyCaptureOverrideFields,
		parseCaptureOverrides,
	} from '../lib/parse-capture-overrides';
	import { parseCaptureSessionLimits } from '../lib/parse-capture-session-limits';
	import CaptureSessionLimits from './capture-session-limits.svelte';

	const FORM_ID = 'capture-execution-session-form';

	interface Props {
		projectId: string;
		environment: Environment;
		executionKey: string;
		onCreated: (session: CreateExecutionRecordingSessionPayload) => void;
		onClose: () => void;
	}

	let { projectId, environment, executionKey, onCreated, onClose }: Props = $props();

	let count = $state(String(DEFAULT_EXECUTION_RECORDING_COUNT));
	let durationMinutes = $state(String(DEFAULT_EXECUTION_RECORDING_DURATION_MS / MINUTE_MS));
	let fields = $state(emptyCaptureOverrideFields());
	let submitting = $state(false);
	let countError = $state<string | undefined>(undefined);
	let durationError = $state<string | undefined>(undefined);
	let fieldErrors = $state<CaptureOverrideFieldErrors>({});
	let error = $state<string | undefined>(undefined);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		countError = undefined;
		durationError = undefined;
		fieldErrors = {};
		error = undefined;
		const limits = parseCaptureSessionLimits(count, durationMinutes);
		const parsedOverrides = parseCaptureOverrides(fields);
		if (!limits.ok) {
			countError = limits.countError;
			durationError = limits.durationError;
		}
		if (!parsedOverrides.ok) {
			fieldErrors = parsedOverrides.errors;
		}
		if (!limits.ok || !parsedOverrides.ok) return;
		submitting = true;
		try {
			const created = await createExecutionRecordingSession({
				projectId,
				environment,
				executionKey,
				count: limits.count,
				durationMs: limits.durationMs,
				...(parsedOverrides.overrides ? { overrides: parsedOverrides.overrides } : {}),
			});
			onCreated(created);
			onClose();
		} catch (caught) {
			error = caught instanceof Error ? caught.message : 'Failed to start capture';
		} finally {
			submitting = false;
		}
	};
</script>

<form id={FORM_ID} class="contents" onsubmit={handleSubmit} novalidate>
	<ModalLayout>
		<CaptureSessionLimits
			bind:count
			bind:durationMinutes
			bind:fields
			{submitting}
			{countError}
			{durationError}
			{fieldErrors}
			{error}
		/>
		{#snippet footer()}
			<ModalFooterActions
				{onClose}
				submitLabel="Start capture"
				submitForm={FORM_ID}
				submitDisabled={submitting}
				submitLoading={submitting}
			/>
		{/snippet}
	</ModalLayout>
</form>
