import type { OrganizationUsageSchema } from '~core/data-types';

export const recordingQuotaExhausted = (
	usage: OrganizationUsageSchema | null | undefined,
): boolean => {
	return (
		usage != null &&
		usage.recordingQuota != null &&
		usage.recordingsCaptured >= usage.recordingQuota
	);
};
