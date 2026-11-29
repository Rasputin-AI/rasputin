import type { ComponentType } from 'react';
import type { EmailTemplateKey } from './email-template-definitions';

const componentModules: Record<EmailTemplateKey, string> = {
	EmailVerificationOtp: '../emails/email-verification-otp-email',
	PasswordResetOtp: '../emails/password-reset-otp-email',
	SendOrganizationInvite: '../emails/send-organization-invite-email',
	WelcomeToRasputin: '../emails/welcome-to-rasputin-email',
};

const componentExports: Record<EmailTemplateKey, string> = {
	EmailVerificationOtp: 'EmailVerificationOtpEmail',
	PasswordResetOtp: 'PasswordResetOtpEmail',
	SendOrganizationInvite: 'SendOrganizationInviteEmail',
	WelcomeToRasputin: 'WelcomeToRasputinEmail',
};

export async function loadEmailComponent(key: EmailTemplateKey): Promise<ComponentType<object>> {
	const module = await import(componentModules[key]);
	return module[componentExports[key]];
}
