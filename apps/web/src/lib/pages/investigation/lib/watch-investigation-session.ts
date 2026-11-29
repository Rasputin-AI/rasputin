import type { InvestigationSessionEvent } from '~core/data-types';
import { API_ORIGIN } from '~core/origin/api-origin';
import { isRecord } from '~utils/is-record';
import { isInvestigationSessionIdle } from './apply-investigation-session-event';

export const watchInvestigationSession = ({
	investigationId,
	onEvent,
	onIdle,
	onError,
}: {
	investigationId: string;
	onEvent: (event: InvestigationSessionEvent) => void;
	onIdle: () => void;
	onError: () => void;
}): (() => void) => {
	const source = new EventSource(
		`${API_ORIGIN}/investigations/${encodeURIComponent(investigationId)}/session/events`,
		{ withCredentials: true },
	);

	source.onmessage = ({ data }) => {
		try {
			const event: unknown = JSON.parse(data);
			if (!isRecord(event) || typeof event.type !== 'string' || !isRecord(event.properties)) return;

			const sessionEvent = event as InvestigationSessionEvent;
			onEvent(sessionEvent);

			if (isInvestigationSessionIdle(sessionEvent)) {
				source.close();
				onIdle();
			}
		} catch {
			source.close();
			onError();
		}
	};

	source.onerror = () => {
		source.close();
		onError();
	};

	return () => source.close();
};
