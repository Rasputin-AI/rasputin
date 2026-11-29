import type { ExecutionRecordingLiveEvent } from '~core/data-types';
import { parseExecutionRecordingLiveEvent } from '~core/lib/parse-execution-recording-live-event';
import { API_ORIGIN } from '~core/origin/api-origin';

export const watchExecutionRecordings = (
	projectId: string,
	onEvent: (event: ExecutionRecordingLiveEvent) => void,
): (() => void) => {
	const source = new EventSource(
		`${API_ORIGIN}/executionTypes/${encodeURIComponent(projectId)}/events`,
		{ withCredentials: true },
	);

	source.onmessage = ({ data }) => {
		const event = parseExecutionRecordingLiveEvent(data);
		if (event) onEvent(event);
	};

	return () => source.close();
};
