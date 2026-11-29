import { ROUTES } from '../constants';
import { WEB_ORIGIN } from '../origin/client-origin';

export const buildInvestigationUrl = (investigationId: string): string => {
	return `${WEB_ORIGIN}${ROUTES.web.dashboard.investigations}/${investigationId}`;
};
