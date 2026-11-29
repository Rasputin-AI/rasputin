import type { Component } from 'svelte';
import { ROUTES } from '~core/constants';
import {
	BlocksSvg,
	BugSvg,
	ChartBarSvg,
	CodeSvg,
	CubeSvg,
	PlayerPlaySvg,
	SettingsSvg,
	UsersSvg,
} from '~ui/lib/assets';

type DashboardNavItem = {
	icon: Component<{ class?: string }>;
	text: string;
	href: string;
};

export const dashboardNavItems = (
	organizationId: string | undefined,
	projectId: string | undefined,
): DashboardNavItem[] => {
	if (projectId) {
		return [
			{ text: 'Errors', icon: BugSvg, href: ROUTES.web.dashboard.project(projectId) },
			{
				text: 'Executions',
				icon: PlayerPlaySvg,
				href: ROUTES.web.dashboard.projectExecutions(projectId),
			},
			{
				text: 'Functions',
				icon: CodeSvg,
				href: ROUTES.web.dashboard.projectFunctions(projectId),
			},
			{
				text: 'Integrations',
				icon: BlocksSvg,
				href: ROUTES.web.dashboard.projectIntegrations(projectId),
			},
			{
				text: 'Settings',
				icon: SettingsSvg,
				href: ROUTES.web.dashboard.projectSettings(projectId),
			},
		];
	}

	if (!organizationId) return [];

	return [
		{ text: 'Projects', icon: CubeSvg, href: ROUTES.web.dashboard.org(organizationId) },
		{
			text: 'Integrations',
			icon: BlocksSvg,
			href: ROUTES.web.dashboard.orgIntegrations(organizationId),
		},
		{ text: 'Team', icon: UsersSvg, href: ROUTES.web.dashboard.orgTeam(organizationId) },
		{
			text: 'Billing & Usage',
			icon: ChartBarSvg,
			href: ROUTES.web.dashboard.orgUsage(organizationId),
		},
	];
};
