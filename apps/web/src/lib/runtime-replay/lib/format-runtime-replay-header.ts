import { formatDurationMs } from '~core/lib/format-duration-ms';
import { captureProfileExplanation, runtimeCaptureCompleteness } from '~core/lib/runtime-replay';
import type { RuntimeExecutionState } from '~db/schemas';

const EXECUTION_KIND_LABELS = {
	http: 'HTTP request',
	serverless: 'Serverless',
	job: 'Job',
	scheduled: 'Scheduled',
	custom: 'Custom',
	interaction: 'Interaction',
	detached: 'Detached',
} as const;

export type RuntimeReplayMetadataRow = {
	label: string;
	value: string;
	tooltip?: string;
	tone?: 'error';
};

export type RuntimeReplayHeader = {
	kind: RuntimeExecutionState['execution']['kind'];
	kindLabel: string;
	method: string | null;
	route: string | null;
	executionName: string | null;
	status: number | null;
	durationLabel: string | null;
	executionId: string;
	startedAt: string | null;
	metadata: RuntimeReplayMetadataRow[];
	banner: string | null;
};

const captureBanner = (state: RuntimeExecutionState): string | null => {
	const dropped = state.truncated?.eventsDropped ?? 0;
	if (dropped > 0) {
		return `Recording dropped ${dropped} ${dropped === 1 ? 'event' : 'events'}.`;
	}
	if (state.capture?.completeness === 'partial') {
		return 'Capture was partial — some values or calls were omitted.';
	}
	if (state.captureProfile.source === 'scope-only' || state.captureProfile.source === 'manual') {
		return captureProfileExplanation(state.captureProfile);
	}
	if (runtimeCaptureCompleteness(state) === 'partial') {
		return 'Capture was partial — some values or calls were omitted.';
	}
	return null;
};

const formatCaptureShare = (inlineWallTimeMs: number, durationMs: number | undefined): string => {
	const time = formatDurationMs(inlineWallTimeMs);
	if (durationMs === undefined || durationMs <= 0) return time;
	const share = Math.min(100, (inlineWallTimeMs / durationMs) * 100);
	const percent =
		share < 10 ? `${(Math.round(share * 10) / 10).toFixed(1)}%` : `${Math.round(share)}%`;
	return `${time} (${percent})`;
};

const requestMetadata = (state: RuntimeExecutionState): RuntimeReplayMetadataRow[] => {
	const request = state.execution.request;
	const rows: RuntimeReplayMetadataRow[] = [];
	if (request?.method) rows.push({ label: 'Method', value: request.method });
	if (request?.route) rows.push({ label: 'Path', value: request.route });
	if (request?.status != null) {
		rows.push({
			label: 'Status',
			value: String(request.status),
			tone: request.status >= 400 ? 'error' : undefined,
		});
	}
	if (state.durationMs != null) {
		rows.push({ label: 'Duration of request', value: formatDurationMs(state.durationMs) });
	}
	if (state.recorder) {
		rows.push({
			label: 'Recording duration',
			value: formatCaptureShare(state.recorder.inlineWallTimeMs, state.durationMs),
			tooltip: 'How much of the request was spent capturing the runtime state',
		});
	}
	return rows;
};

export const formatReplayLifecycleTitle = (
	kind: RuntimeExecutionState['execution']['kind'],
): string => {
	if (kind === 'http' || kind === 'serverless') return 'Request lifecycle';
	if (kind === 'job') return 'Job lifecycle';
	return 'Execution lifecycle';
};

export const formatRuntimeReplayHeader = (state: RuntimeExecutionState): RuntimeReplayHeader => {
	const request = state.execution.request;
	return {
		kind: state.execution.kind,
		kindLabel: EXECUTION_KIND_LABELS[state.execution.kind],
		method: request?.method ?? null,
		route: request?.route ?? null,
		executionName: state.execution.name ?? null,
		status: request?.status ?? null,
		durationLabel: state.durationMs == null ? null : formatDurationMs(state.durationMs),
		executionId: state.executionId,
		startedAt: state.startedAt ?? null,
		metadata: requestMetadata(state),
		banner: captureBanner(state),
	};
};
