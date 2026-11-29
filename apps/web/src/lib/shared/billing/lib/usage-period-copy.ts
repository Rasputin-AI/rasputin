export const usagePeriodLabel = (entitled: boolean): string =>
	entitled ? 'billing period' : 'monthly period';

export const usagePeriodThis = (entitled: boolean): string => `this ${usagePeriodLabel(entitled)}`;

export const recordingsQuotaUsageLine = (
	captured: number,
	quota: number,
	entitled: boolean,
): string => `${captured} of ${quota} used ${usagePeriodThis(entitled)}`;
