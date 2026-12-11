import { ROUTES } from '~core/constants';
import type { DeploymentMode } from '~env/deployment';
import { hasSignedOAuthQuery } from '../lib/shared/auth/has-signed-oauth-query';

export type WebLayoutUser = {
	emailVerified: boolean;
	organization?: {
		id: string;
		onboarding_completed_at: Date | string | null;
	};
};

const dashboardRoot = ROUTES.web.dashboard.root;
const docsRoot = ROUTES.web.documentation.root;
const acceptInvitation = ROUTES.web.acceptInvitation;

const isInviteAcceptPath = (pathname: string) =>
	pathname === acceptInvitation || pathname.startsWith(`${acceptInvitation}/`);

const isDashboardPath = (pathname: string) =>
	pathname === dashboardRoot || pathname.startsWith(`${dashboardRoot}/`);

const isDocsPath = (pathname: string) =>
	pathname === docsRoot || pathname.startsWith(`${docsRoot}/`);

const isBlogPath = (pathname: string) =>
	pathname === ROUTES.web.blog || pathname.startsWith(`${ROUTES.web.blog}/`);

const isScanPath = (pathname: string) => pathname.startsWith('/scan/');

const requiresSession = (pathname: string) =>
	isDashboardPath(pathname) ||
	pathname === ROUTES.web.onboarding ||
	pathname === ROUTES.web.verifyEmail;

const isPublicPath = (pathname: string) =>
	pathname === ROUTES.web.root ||
	pathname === ROUTES.web.auth ||
	pathname === ROUTES.web.verifyEmail ||
	pathname === ROUTES.web.pricing ||
	pathname === ROUTES.web.agentOnboarding ||
	isInviteAcceptPath(pathname) ||
	isDocsPath(pathname) ||
	isBlogPath(pathname) ||
	isScanPath(pathname);

const orgHome = (organizationId: string) => ROUTES.web.dashboard.org(organizationId);

export const resolveWebLayoutRedirect = (
	pathname: string,
	currentUser: WebLayoutUser | null | undefined,
	search = '',
	deploymentMode: DeploymentMode = 'cloud',
): string | null => {
	if (deploymentMode === 'self-hosted' && pathname === ROUTES.web.root) {
		pathname = dashboardRoot;
	}

	if (!currentUser) {
		return requiresSession(pathname) ? ROUTES.web.auth : null;
	}

	if (!currentUser.emailVerified) {
		return isPublicPath(pathname) ? null : ROUTES.web.verifyEmail;
	}

	const organization = currentUser.organization;
	const onboardingComplete = Boolean(organization?.onboarding_completed_at);

	if (!organization || !onboardingComplete) {
		return isPublicPath(pathname) ||
			pathname === ROUTES.web.onboarding ||
			pathname === ROUTES.web.mcpConsent
			? null
			: ROUTES.web.onboarding;
	}

	if (pathname === ROUTES.web.onboarding || pathname === ROUTES.web.verifyEmail) {
		return hasSignedOAuthQuery(search) && pathname === ROUTES.web.verifyEmail
			? null
			: orgHome(organization.id);
	}

	if (pathname === dashboardRoot) {
		return orgHome(organization.id);
	}

	return null;
};
