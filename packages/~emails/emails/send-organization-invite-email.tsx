import {
	Body,
	Container,
	Head,
	Heading,
	Hr,
	Html,
	Preview,
	Section,
	Tailwind,
	Text,
} from 'react-email';
import { EmailButton } from '../components/email-button';
import { EmailLogo } from '../components/email-logo';
import { emailTailwindConfig } from '../lib/email-tailwind-config';
import type { SendOrganizationInviteEmailProps } from '../lib/email-template-definitions';
import { EMAIL_TEMPLATES } from '../lib/email-templates';
import type { EmailTemplate } from '../lib/types';

const SendOrganizationInviteEmail: EmailTemplate<SendOrganizationInviteEmailProps> = ({
	email,
	organizationName,
	inviteLink,
}) => {
	const previewText = `Join ${organizationName} on Rasputin`;

	return (
		<Html lang="en">
			<Preview>{previewText}</Preview>
			<Tailwind config={emailTailwindConfig}>
				<Head>
					<title>Join {organizationName} on Rasputin</title>
				</Head>
				<Body className="mx-auto my-0 bg-background-alternative px-4 py-10 font-sans">
					<Container className="mx-auto max-w-130 rounded-md border border-solid border-border-default bg-background-default px-7 py-8">
						<EmailLogo />
						<Heading className="m-0 mt-6 mb-4 text-[22px] font-semibold leading-tight text-foreground-default">
							Join {organizationName} on Rasputin
						</Heading>

						<Text className="m-0 mb-6 text-base leading-normal text-foreground-light">
							You&apos;ve been invited to join{' '}
							<strong className="text-foreground-default">{organizationName}</strong> on Rasputin.
							Click below to join your team.
						</Text>

						<Section className="mb-6 text-left">
							<EmailButton href={inviteLink}>Join organization</EmailButton>
						</Section>

						<Hr className="my-8 border-border-muted" />

						<Text className="m-0 text-xs leading-normal text-foreground-lighter">
							This email was sent to {email}. If you were not expecting it, you can ignore it.
						</Text>
					</Container>
				</Body>
			</Tailwind>
		</Html>
	);
};

SendOrganizationInviteEmail.PreviewProps = {
	email: 'jordan@example.com',
	organizationName: 'Acme',
	inviteLink: 'https://example.com/accept-organization-invite/abc123',
};
SendOrganizationInviteEmail.subject = EMAIL_TEMPLATES.SendOrganizationInvite.subject;

export { SendOrganizationInviteEmail };
export default SendOrganizationInviteEmail;
