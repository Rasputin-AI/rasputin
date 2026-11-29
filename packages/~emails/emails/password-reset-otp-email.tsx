import { Body, Container, Head, Heading, Hr, Html, Preview, Tailwind, Text } from 'react-email';
import { EmailLogo } from '../components/email-logo';
import { emailTailwindConfig } from '../lib/email-tailwind-config';
import type { PasswordResetOtpEmailProps } from '../lib/email-template-definitions';
import { EMAIL_TEMPLATES } from '../lib/email-templates';
import type { EmailTemplate } from '../lib/types';

const PasswordResetOtpEmail: EmailTemplate<PasswordResetOtpEmailProps> = ({ otp }) => {
	const previewText = `Your password reset code is ${otp}`;

	return (
		<Html lang="en">
			<Preview>{previewText}</Preview>
			<Tailwind config={emailTailwindConfig}>
				<Head>
					<title>Reset your password</title>
				</Head>
				<Body className="mx-auto my-0 bg-background-alternative px-4 py-10 font-sans">
					<Container className="mx-auto max-w-130 rounded-md border border-solid border-border-default bg-background-default px-7 py-8">
						<EmailLogo />
						<Heading className="m-0 mt-6 mb-4 text-[22px] font-semibold leading-tight text-foreground-default">
							Reset your password
						</Heading>

						<Text className="m-0 mb-6 text-base leading-normal text-foreground-light">
							Enter this code to reset your password:
						</Text>

						<Text className="m-0 mb-6 text-[32px] font-semibold tracking-[0.3em] text-foreground-default">
							{otp}
						</Text>

						<Text className="m-0 text-sm leading-normal text-foreground-lighter">
							This code expires in 5 minutes. If you did not request a password reset, you can
							ignore this email.
						</Text>

						<Hr className="my-8 border-border-muted" />

						<Text className="m-0 text-xs leading-normal text-foreground-lighter">
							Rasputin AI · Password reset
						</Text>
					</Container>
				</Body>
			</Tailwind>
		</Html>
	);
};

PasswordResetOtpEmail.PreviewProps = { otp: '482916' };
PasswordResetOtpEmail.subject = EMAIL_TEMPLATES.PasswordResetOtp.subject;

export { PasswordResetOtpEmail };
export default PasswordResetOtpEmail;
