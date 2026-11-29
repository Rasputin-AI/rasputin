import { ROUTES } from '../constants';
import { WEB_ORIGIN } from '../origin/client-origin';

export const buildErrorGroupUrl = (projectId: string, errorGroupId: string): string => {
	return `${WEB_ORIGIN}${ROUTES.web.dashboard.projectErrorGroup(projectId, errorGroupId)}`;
};
