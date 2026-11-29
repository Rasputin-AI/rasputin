import env from '~env';

export const usageExempt = (organizationFlag: boolean): boolean => {
	return organizationFlag || !env.features.cloudEntitlements;
};
