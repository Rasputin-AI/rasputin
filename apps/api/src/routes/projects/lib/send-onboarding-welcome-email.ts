import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { EMAIL_TEMPLATES, resend } from '~emails';
import env from '~env';

export const sendOnboardingWelcomeEmail = async (input: {
	organizationId: string;
	userId: string;
	email: string;
	name: string;
	contextId?: string;
}) => {
	if (!env.features.email) return;

	try {
		const owner = await db
			.selectFrom(TABLES.Member)
			.select('id')
			.where('organizationId', '=', input.organizationId)
			.where('userId', '=', input.userId)
			.where('role', '=', 'owner')
			.executeTakeFirst();

		if (!owner) return;

		const result = await resend.sendEmail(input.email, EMAIL_TEMPLATES.WelcomeToRasputin, {
			name: input.name,
		});

		logger.info('Onboarding welcome email sent', input.contextId, {
			email: input.email,
			organizationId: input.organizationId,
			resendId: result?.id,
		});
	} catch (error) {
		logger.error('Failed to send onboarding welcome email', input.contextId, {
			email: input.email,
			organizationId: input.organizationId,
			error: error instanceof Error ? error.message : String(error),
		});
	}
};
