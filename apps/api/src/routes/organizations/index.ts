import { Elysia } from 'elysia';
import { completeOrganizationOnboardingHandler } from './complete-organization-onboarding.handler';
import { getOrganizationBillingPlanHandler } from './get-organization-billing-plan.handler';
import { getOrganizationToolkitConnectionsHandler } from './get-organization-toolkit-connections.handler';
import { getOrganizationUsageHandler } from './get-organization-usage.handler';
import { integrationsSummaryHandler } from './integrations-summary.handler';
import { patchOrganizationBillingSettingsHandler } from './patch-organization-billing-settings.handler';
import { postOrganizationLogoHandler } from './post-organization-logo.handler';
import { postOrganizationUsageTopupHandler } from './post-organization-usage-topup.handler';

export const organizationsRoute = new Elysia().group('/organizations', (group) =>
	group
		.use(integrationsSummaryHandler)
		.use(getOrganizationToolkitConnectionsHandler)
		.use(getOrganizationBillingPlanHandler)
		.use(getOrganizationUsageHandler)
		.use(patchOrganizationBillingSettingsHandler)
		.use(postOrganizationUsageTopupHandler)
		.use(postOrganizationLogoHandler)
		.use(completeOrganizationOnboardingHandler),
);
