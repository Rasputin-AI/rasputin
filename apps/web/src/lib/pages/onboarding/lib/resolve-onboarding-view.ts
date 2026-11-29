import { ONBOARDING_STEP } from './onboarding-steps';

type OnboardingView = 'organization' | 'integrations' | 'project' | 'projectIntegrations';

export const resolveOnboardingView = (input: {
	hasOrganization: boolean;
	step: string | null;
	projectName: string;
}): OnboardingView => {
	if (!input.hasOrganization) return 'organization';
	if (input.step === ONBOARDING_STEP.project) return 'project';
	if (input.step === ONBOARDING_STEP.projectIntegrations && input.projectName) {
		return 'projectIntegrations';
	}
	return 'integrations';
};
