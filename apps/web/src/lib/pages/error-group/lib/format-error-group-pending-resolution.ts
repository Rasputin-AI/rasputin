import type { ErrorGroupDetailSchema } from '~core/data-types';

export const hasErrorGroupPendingResolution = (group: ErrorGroupDetailSchema): boolean => {
	return group.pending_resolution_type !== null;
};
