import { ROUTES } from '~core/constants';

export type ProjectDashboardTab =
	| 'errors'
	| 'executions'
	| 'functions'
	| 'execution-type'
	| 'integrations'
	| 'settings'
	| 'error-group';

export const projectDashboardTab = (pathname: string, projectId: string): ProjectDashboardTab => {
	const home = ROUTES.web.dashboard.project(projectId);
	if (!pathname.startsWith(`${home}/`)) return 'errors';

	const [section, ...nested] = pathname.slice(home.length + 1).split('/');
	if (section === 'executions') return nested.length > 0 ? 'execution-type' : 'executions';
	if (section === 'functions') return 'functions';
	if (section === 'integrations') return 'integrations';
	if (section === 'settings') return 'settings';
	if (section === 'errors') return 'error-group';
	return 'errors';
};
