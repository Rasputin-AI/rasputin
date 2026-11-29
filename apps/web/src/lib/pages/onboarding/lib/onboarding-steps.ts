import { ROUTES } from '~core/constants';

export const ONBOARDING_STEP = {
	organization: 'organization',
	integrations: 'integrations',
	project: 'project',
	projectIntegrations: 'project-integrations',
} as const;

export type OnboardingStep = (typeof ONBOARDING_STEP)[keyof typeof ONBOARDING_STEP];

export const getOnboardingStepUrl = (step: OnboardingStep, projectName?: string): string => {
	const searchParams = new URLSearchParams({ step });
	if (projectName) searchParams.set('projectName', projectName);

	return `${ROUTES.web.onboarding}?${searchParams}`;
};
