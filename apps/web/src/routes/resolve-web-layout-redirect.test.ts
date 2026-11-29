import { expect, test } from 'bun:test';
import { ROUTES } from '~core/constants';
import { resolveWebLayoutRedirect, type WebLayoutUser } from './resolve-web-layout-redirect';

const unverified: WebLayoutUser = { emailVerified: false };
const verifiedNoOrg: WebLayoutUser = { emailVerified: true };
const verifiedIncompleteOrg: WebLayoutUser = {
	emailVerified: true,
	organization: { id: 'org_incomplete', onboarding_completed_at: null },
};
const verifiedCompleteOrg: WebLayoutUser = {
	emailVerified: true,
	organization: { id: 'org_123', onboarding_completed_at: '2026-01-01T00:00:00.000Z' },
};

const invitePath = `${ROUTES.web.acceptInvitation}/inv_123`;
const orgHome = ROUTES.web.dashboard.org('org_123');
const dashboardPath = ROUTES.web.dashboard.root;

test('sends signed-out users to auth on protected routes', () => {
	expect(resolveWebLayoutRedirect(dashboardPath, null)).toBe(ROUTES.web.auth);
	expect(resolveWebLayoutRedirect(orgHome, null)).toBe(ROUTES.web.auth);
	expect(resolveWebLayoutRedirect(ROUTES.web.onboarding, null)).toBe(ROUTES.web.auth);
	expect(resolveWebLayoutRedirect(ROUTES.web.verifyEmail, null)).toBe(ROUTES.web.auth);
});

test('lets signed-out users stay on public routes', () => {
	expect(resolveWebLayoutRedirect(ROUTES.web.root, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.auth, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.mcpConsent, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.pricing, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.documentation.root, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.blog, null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.blogPost('introducing-rasputin'), null)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.agentOnboarding, null)).toBeNull();
	expect(resolveWebLayoutRedirect(invitePath, null)).toBeNull();
});

test('sends unverified users to verify-email except public routes and invite-accept', () => {
	expect(resolveWebLayoutRedirect(dashboardPath, unverified)).toBe(ROUTES.web.verifyEmail);
	expect(resolveWebLayoutRedirect(ROUTES.web.onboarding, unverified)).toBe(ROUTES.web.verifyEmail);
	expect(resolveWebLayoutRedirect(ROUTES.web.root, unverified)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.auth, unverified)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.mcpConsent, unverified)).toBe(ROUTES.web.verifyEmail);
	expect(resolveWebLayoutRedirect(ROUTES.web.pricing, unverified)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.documentation.root, unverified)).toBeNull();
	expect(
		resolveWebLayoutRedirect(ROUTES.web.documentation.sdks.node.installation, unverified),
	).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.verifyEmail, unverified)).toBeNull();
	expect(resolveWebLayoutRedirect(invitePath, unverified)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.blog, unverified)).toBeNull();
	expect(
		resolveWebLayoutRedirect(ROUTES.web.blogPost('introducing-rasputin'), unverified),
	).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.agentOnboarding, unverified)).toBeNull();
});

test('sends verified users without a completed org to onboarding except public routes', () => {
	expect(resolveWebLayoutRedirect(dashboardPath, verifiedNoOrg)).toBe(ROUTES.web.onboarding);
	expect(resolveWebLayoutRedirect(ROUTES.web.onboarding, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.root, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.auth, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.mcpConsent, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.pricing, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.documentation.root, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.verifyEmail, verifiedNoOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(invitePath, verifiedNoOrg)).toBeNull();

	expect(resolveWebLayoutRedirect(dashboardPath, verifiedIncompleteOrg)).toBe(
		ROUTES.web.onboarding,
	);
	expect(resolveWebLayoutRedirect(ROUTES.web.onboarding, verifiedIncompleteOrg)).toBeNull();
	expect(
		resolveWebLayoutRedirect(
			ROUTES.web.documentation.sdks.node.installation,
			verifiedIncompleteOrg,
		),
	).toBeNull();
	expect(resolveWebLayoutRedirect(invitePath, verifiedIncompleteOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.blog, verifiedIncompleteOrg)).toBeNull();
	expect(
		resolveWebLayoutRedirect(ROUTES.web.blogPost('introducing-rasputin'), verifiedNoOrg),
	).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.agentOnboarding, verifiedIncompleteOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.agentOnboarding, verifiedNoOrg)).toBeNull();
});

test('sends completed orgs off onboarding and verify-email onto the org home', () => {
	expect(resolveWebLayoutRedirect(ROUTES.web.onboarding, verifiedCompleteOrg)).toBe(orgHome);
	expect(resolveWebLayoutRedirect(ROUTES.web.verifyEmail, verifiedCompleteOrg)).toBe(orgHome);
	expect(resolveWebLayoutRedirect(ROUTES.web.dashboard.root, verifiedCompleteOrg)).toBe(orgHome);
	expect(resolveWebLayoutRedirect(orgHome, verifiedCompleteOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.auth, verifiedCompleteOrg)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.mcpConsent, verifiedCompleteOrg)).toBeNull();
});

const oauthSearch = '?client_id=cursor&sig=abc';

test('keeps oauth continuation on verify-email and consent instead of org home', () => {
	expect(
		resolveWebLayoutRedirect(ROUTES.web.verifyEmail, verifiedCompleteOrg, oauthSearch),
	).toBeNull();
	expect(
		resolveWebLayoutRedirect(ROUTES.web.mcpConsent, verifiedCompleteOrg, oauthSearch),
	).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.auth, verifiedCompleteOrg, oauthSearch)).toBeNull();
	expect(resolveWebLayoutRedirect(ROUTES.web.verifyEmail, verifiedCompleteOrg)).toBe(orgHome);
});
