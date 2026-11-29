import type { ExecutionRecordingSessionStatus } from '~core/data-types';

export const parseSessionStatus = (value: string): ExecutionRecordingSessionStatus => {
	if (value === 'active' || value === 'cancelled' || value === 'expired' || value === 'complete') {
		return value;
	}

	return 'expired';
};
