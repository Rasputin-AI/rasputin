import { ROUTES } from '~core/constants';
import { projectDashboardTab } from './dashboard-tab';

export const hrefForSwitchedProject = (
	pathname: string,
	fromProjectId: string,
	toProjectId: string,
): string => {
	const tab = projectDashboardTab(pathname, fromProjectId);
	if (tab === 'functions') return ROUTES.web.dashboard.projectFunctions(toProjectId);
	if (tab === 'executions' || tab === 'execution-type') {
		return ROUTES.web.dashboard.projectExecutions(toProjectId);
	}
	if (tab === 'integrations') return ROUTES.web.dashboard.projectIntegrations(toProjectId);
	if (tab === 'settings') return ROUTES.web.dashboard.projectSettings(toProjectId);
	return ROUTES.web.dashboard.project(toProjectId);
};
