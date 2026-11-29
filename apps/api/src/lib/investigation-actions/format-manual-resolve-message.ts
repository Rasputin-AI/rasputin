import type { ManualResolveErrorGroupResult } from '~db/services/error-groups-service';

export const formatManualResolveMessage = (result: ManualResolveErrorGroupResult): string => {
	switch (result.status) {
		case 'resolved':
			return 'Marked the error as resolved.';
		case 'already_resolved':
			return 'This error is already resolved.';
		case 'investigating':
			return 'An investigation is still running for this error.';
		case 'not_found':
			return 'Error not found.';
	}
};
