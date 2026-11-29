import { Body, Container, Head, Heading, Html, Link, Preview, Tailwind, Text } from 'react-email';
import { RASPUTIN_PIERRE_EMAIL } from '~core/constants';
import { EmailLogo } from '../components/email-logo';
import { emailTailwindConfig } from '../lib/email-tailwind-config';
import type { WelcomeToRasputinEmailProps } from '../lib/email-template-definitions';
import { EMAIL_TEMPLATES } from '../lib/email-templates';
import type { EmailTemplate } from '../lib/types';

const WelcomeToRasputinEmail: EmailTemplate<WelcomeToRasputinEmailProps> = ({ name }) => {
	const firstName = name.trim().split(/\s+/)[0] ?? '';
	const greeting = firstName ? `Hi ${firstName},` : 'Hi,';
	const previewText = 'Thanks for giving Rasputin a try!';

	return (
		<Html lang="en">
			<Preview>{previewText}</Preview>
			<Tailwind config={emailTailwindConfig}>
				<Head>
					<title>Welcome to Rasputin!</title>
				</Head>
				<Body className="mx-auto my-0 bg-background-alternative px-4 py-10 font-sans">
					<Container className="mx-auto max-w-130 rounded-md border border-solid border-border-default bg-background-default px-7 py-8">
						<EmailLogo />
						<Heading className="m-0 mt-6 mb-4 text-[22px] font-semibold leading-tight text-foreground-default">
							Welcome to Rasputin!
						</Heading>

						<Text className="m-0 mb-4 text-base leading-normal text-foreground-light">
							{greeting}
						</Text>

						<Text className="m-0 mb-4 text-base leading-normal text-foreground-light">
							Thanks for giving Rasputin a try!
						</Text>

						<Text className="m-0 mb-4 text-base leading-normal text-foreground-light">
							Whether you have feedback, something you&apos;d like us to build, or need help with
							anything at all, we&apos;d love to hear from you. Don&apos;t hesitate. We mean it :)
						</Text>

						<Text className="m-0 mb-4 text-base leading-normal text-foreground-light">
							You can reach our co-founder and developer Pierre directly at{' '}
							<Link
								href={`mailto:${RASPUTIN_PIERRE_EMAIL}`}
								className="text-foreground-default underline"
							>
								{RASPUTIN_PIERRE_EMAIL}
							</Link>
							. He reads every email and replies as quickly as he can.
						</Text>

						<Text className="m-0 mb-6 text-base leading-normal text-foreground-light">
							Have fun with Rasputin!
						</Text>

						<Text className="m-0 text-base leading-normal text-foreground-light">
							The Rasputin Team
						</Text>
					</Container>
				</Body>
			</Tailwind>
		</Html>
	);
};

WelcomeToRasputinEmail.PreviewProps = { name: 'Jordan' };
WelcomeToRasputinEmail.subject = EMAIL_TEMPLATES.WelcomeToRasputin.subject;

export { WelcomeToRasputinEmail };
export default WelcomeToRasputinEmail;
