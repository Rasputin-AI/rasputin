import type { EmailTemplateDefinition, EmailTemplateKey } from './email-template-definitions';

export const EMAIL_TEMPLATES = {
	EmailVerificationOtp: {
		key: 'EmailVerificationOtp',
		subject: 'Verify your email',
	},
	PasswordResetOtp: {
		key: 'PasswordResetOtp',
		subject: 'Reset your password',
	},
	SendOrganizationInvite: {
		key: 'SendOrganizationInvite',
		subject: "You've been invited to join a team on Rasputin",
	},
	WelcomeToRasputin: {
		key: 'WelcomeToRasputin',
		subject: 'Welcome to Rasputin!',
	},
} as const satisfies {
	[K in EmailTemplateKey]: EmailTemplateDefinition<K>;
};
