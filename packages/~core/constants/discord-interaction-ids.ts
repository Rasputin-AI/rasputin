const LAUNCH_INVESTIGATION_PREFIX = 'investigate:';

export const buildLaunchInvestigationCustomId = (errorGroupId: string): string => {
	return `${LAUNCH_INVESTIGATION_PREFIX}${errorGroupId}`;
};

export const parseLaunchInvestigationCustomId = (customId: string): string | null => {
	if (!customId.startsWith(LAUNCH_INVESTIGATION_PREFIX)) return null;

	const errorGroupId = customId.slice(LAUNCH_INVESTIGATION_PREFIX.length);
	return errorGroupId.length > 0 ? errorGroupId : null;
};
