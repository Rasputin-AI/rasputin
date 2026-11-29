import { FREE_PLAN } from '~core/constants';
import type { OrganizationUsageSchema } from '~core/data-types';

export const recordingRetentionDays = (usage: OrganizationUsageSchema | null): number => {
	return usage?.recordingRetentionDays ?? FREE_PLAN.recordingRetentionDays;
};
