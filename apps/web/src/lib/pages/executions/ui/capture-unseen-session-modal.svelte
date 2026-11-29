<script lang="ts">
	import {
		DEFAULT_EXECUTION_RECORDING_COUNT,
		DEFAULT_EXECUTION_RECORDING_DURATION_MS,
		MINUTE_MS,
	} from '~core/constants';
	import type { CreateExecutionRecordingSessionPayload } from '~core/data-types';
	import type { RecordableExecutionKind } from '~core/lib/execution-recording-key';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { ModalFooterActions, ModalLayout } from '~ui/lib/components';
	import { createExecutionRecordingSession } from '../lib';
	import {
		type CaptureOverrideFieldErrors,
		emptyCaptureOverrideFields,
		parseCaptureOverrides,
	} from '../lib/parse-capture-overrides';
	import { parseCaptureSessionLimits } from '../lib/parse-capture-session-limits';
	import { parseCaptureUnseenIdentity } from '../lib/parse-capture-unseen-identity';
	import CaptureSessionLimits from './capture-session-limits.svelte';
	import CaptureUnseenIdentity from './capture-unseen-identity.svelte';

	const FORM_ID = 'capture-unseen-execution-session-form';

	interface Props {
		projectId: string;
		onCreated: (session: CreateExecutionRecordingSessionPayload) => void;
		onClose: () => void;
	}

	let { projectId, onCreated, onClose }: Props = $props();

	let environment = $state<Environment>('production');
	let kind = $state<RecordableExecutionKind>('http');
	let httpMethod = $state('GET');
	let route = $state('');
	let name = $state('');
	let count = $state(String(DEFAULT_EXECUTION_RECORDING_COUNT));
	let durationMinutes = $state(String(DEFAULT_EXECUTION_RECORDING_DURATION_MS / MINUTE_MS));
	let fields = $state(emptyCaptureOverrideFields());
	let submitting = $state(false);
	let routeError = $state<string | undefined>(undefined);
	let nameError = $state<string | undefined>(undefined);
	let countError = $state<string | undefined>(undefined);
	let durationError = $state<string | undefined>(undefined);
	let fieldErrors = $state<CaptureOverrideFieldErrors>({});
	let error = $state<string | undefined>(undefined);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		routeError = undefined;
		nameError = undefined;
		countError = undefined;
		durationError = undefined;
		fieldErrors = {};
		error = undefined;

		const identity = parseCaptureUnseenIdentity({ environment, kind, httpMethod, route, name });
		const limits = parseCaptureSessionLimits(count, durationMinutes);
		const parsedOverrides = parseCaptureOverrides(fields);

		if (!identity.ok) {
			routeError = identity.routeError;
			nameError = identity.nameError;
		}

		if (!limits.ok) {
			countError = limits.countError;
			durationError = limits.durationError;
		}

		if (!parsedOverrides.ok) {
			fieldErrors = parsedOverrides.errors;
		}

		if (!identity.ok || !limits.ok || !parsedOverrides.ok) return;

		submitting = true;
		try {
			const created = await createExecutionRecordingSession({
				projectId,
				environment: identity.environment,
				executionKey: identity.executionKey,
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
		<div class="flex flex-col gap-3">
			<CaptureUnseenIdentity
				bind:environment
				bind:kind
				bind:httpMethod
				bind:route
				bind:name
				{submitting}
				{routeError}
				{nameError}
			/>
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
		</div>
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
