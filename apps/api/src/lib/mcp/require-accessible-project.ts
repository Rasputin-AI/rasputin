import { Projects } from '~db/services';

export const requireAccessibleProject = async (userId: string, projectId: string) => {
	const project = await Projects.findAccessibleForUser({ userId, projectId });
	return project ?? null;
};
