import type { Environment } from '~db/schemas';
import { isRecord } from '~utils/is-record';
import type { ExecutionRecordingLiveEvent } from '../data-types/execution-recording';

export const parseExecutionRecordingLiveEvent = (
	raw: string,
): ExecutionRecordingLiveEvent | null => {
	try {
		const value: unknown = JSON.parse(raw);

		if (!isRecord(value)) return null;
		if (typeof value.execution_key !== 'string' || value.execution_key.length === 0) return null;
		if (typeof value.environment !== 'string' || value.environment.length === 0) return null;

		return {
			execution_key: value.execution_key,
			environment: value.environment as Environment,
			kind:
				value.kind === 'session_seen' || value.kind === 'recording_captured'
					? value.kind
					: 'recording_captured',
		};
	} catch {
		return null;
	}
};
