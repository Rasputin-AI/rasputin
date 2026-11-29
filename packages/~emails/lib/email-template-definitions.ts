export type EmailVerificationOtpEmailProps = {
	otp: string;
};

export type PasswordResetOtpEmailProps = {
	otp: string;
};

export type SendOrganizationInviteEmailProps = {
	email: string;
	organizationName: string;
	inviteLink: string;
};

export type WelcomeToRasputinEmailProps = {
	name: string;
};

export type EmailTemplatePropsMap = {
	EmailVerificationOtp: EmailVerificationOtpEmailProps;
	PasswordResetOtp: PasswordResetOtpEmailProps;
	SendOrganizationInvite: SendOrganizationInviteEmailProps;
	WelcomeToRasputin: WelcomeToRasputinEmailProps;
};

export type EmailTemplateKey = keyof EmailTemplatePropsMap;

export type EmailTemplateDefinition<K extends EmailTemplateKey = EmailTemplateKey> = {
	readonly key: K;
	readonly subject: string;
};

export type RegisteredEmailTemplate = {
	[K in EmailTemplateKey]: EmailTemplateDefinition<K>;
}[EmailTemplateKey];

export type EmailTemplateProps<T extends RegisteredEmailTemplate> = EmailTemplatePropsMap[T['key']];
