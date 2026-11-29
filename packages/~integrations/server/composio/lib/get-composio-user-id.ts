export const getComposioUserId = (organizationId: string): string => {
	return `org_${organizationId}:integration`;
};
