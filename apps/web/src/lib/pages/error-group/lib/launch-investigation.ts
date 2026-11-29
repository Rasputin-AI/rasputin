import { api } from '~api';
import type { BillingBlockCode } from '~core/constants';
import { isBillingBlockCode } from '~core/lib/is-billing-block-code';

type LaunchInvestigationResponse = {
	success: boolean;
	errorMessage?: string;
	billingCode?: BillingBlockCode;
};

export const launchInvestigation = async (
	errorGroupId: string,
): Promise<LaunchInvestigationResponse> => {
	const { error } = await api.errorGroups({ errorGroupId }).launchInvestigation.post();

	if (error) {
		const rawCode = 'code' in error.value ? error.value.code : undefined;

		return {
			success: false,
			errorMessage: error.value.message ?? 'Failed to launch investigation',
			billingCode: isBillingBlockCode(rawCode) ? rawCode : undefined,
		};
	}

	return {
		success: true,
	};
};
