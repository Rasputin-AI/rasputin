import type { ExecutionRecordingListItem } from '~core/data-types';
import { formatDurationMs } from '~core/lib/format-duration-ms';
import { formatExecutionKindLabel } from './format-execution-type-title';

export const formatRecordingDuration = (durationMs: number | null): string => {
	if (durationMs == null) return '—';
	return formatDurationMs(durationMs);
};

export const formatRecordingType = (recording: ExecutionRecordingListItem): string => {
	if (recording.kind === 'http') {
		const method = recording.request_method?.trim();
		return method ? `HTTP ${method}` : 'HTTP request';
	}

	return formatExecutionKindLabel(recording.kind);
};

export const formatRecordingStatus = (recording: ExecutionRecordingListItem): string =>
	recording.request_status == null ? '—' : String(recording.request_status);

export const formatSessionRemaining = (expiresAt: Date | string): string => {
	const remainingMs = new Date(expiresAt).getTime() - Date.now();
	const minutes = Math.max(0, Math.round(remainingMs / 60_000));
	if (minutes < 1) return 'less than a minute left';
	if (minutes < 60) return `${minutes}m left`;
	return `${Math.round(minutes / 60)}h left`;
};
