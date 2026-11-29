import type { OnThisPageItem } from '$lib/shared/on-this-page/on-this-page-item';
import { FREE_PLAN, PRO_PLAN, SCALE_PLAN } from '~core/constants';
import {
	type PolicyDate,
	type PolicySection,
	policyHeading,
	policyLink,
	policyList,
	policyParagraph,
} from './legal-policy';

const POSTHOG_PRIVACY = 'https://posthog.com/privacy';
const STRIPE_PRIVACY = 'https://stripe.com/privacy';
const NEON_PRIVACY = 'https://neon.tech/privacy-policy';
const FLY_PRIVACY = 'https://fly.io/legal/privacy-policy';
const RESEND_PRIVACY = 'https://resend.com/legal/privacy-policy';
const SLACK_PRIVACY = 'https://slack.com/trust/privacy/privacy-policy';
const GITHUB_PRIVACY =
	'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';
const GOOGLE_PRIVACY = 'https://policies.google.com/privacy';

export const PRIVACY_POLICY_CREATED_ON: PolicyDate = {
	iso: '2026-11-28',
	label: 'November 28, 2026',
};

export const PRIVACY_POLICY_UPDATED_ON: PolicyDate = PRIVACY_POLICY_CREATED_ON;

export const PRIVACY_POLICY_DESCRIPTION =
	'This page explains what personal information Rasputin collects, how we use it, and the choices you have.';

export const privacyPolicySections: PolicySection[] = [
	{
		id: 'introduction',
		label: 'Introduction',
		blocks: [
			policyParagraph(
				'This Privacy Policy describes how Rasputin AI (“Rasputin,” “we,” “us”) collects, uses, and shares personal information when you use the hosted Rasputin product at rasputinai.dev, visit our website or documentation, or contact us.',
			),
			policyParagraph(
				'If you run Rasputin on your own infrastructure, this policy covers the website and any cloud features you use. We do not receive data from your self-hosted instance unless you send it to us.',
			),
			policyParagraph(
				'By using Rasputin, you acknowledge the practices described here. If you do not agree, please do not use the product or website.',
			),
		],
	},
	{
		id: 'information-we-collect',
		label: 'Information we collect',
		blocks: [
			policyParagraph(
				'What we collect depends on how you use Rasputin: creating an account, sending telemetry, connecting integrations, or only visiting the site.',
			),
			policyHeading('account-information', 'Account information'),
			policyParagraph(
				'When you create or sign in to an account, we collect your email address, name, profile image, and sign-in method. If you sign in with GitHub or Google, we receive identifiers and profile details from that provider.',
			),
			policyHeading('organization-and-billing', 'Organization and billing'),
			policyParagraph(
				'We store organization names, members, invitations, and plan details. Payments are processed by Stripe. We do not store full card numbers.',
			),
			policyHeading('telemetry-you-send', 'Telemetry you send'),
			policyParagraph(
				'The SDK and connected agents send production data you configure, which can include errors, stack traces, performance metrics, and execution recordings (function calls, arguments, and return values). You control what is recorded. We redact common secrets at ingest, after the data leaves your app.',
			),
			policyHeading('integrations', 'Integrations you connect'),
			policyParagraph(
				'If you connect GitHub, Slack, Discord, or an MCP client, we store the tokens and metadata needed to provide that feature, such as repository access you grant, alert channels, and client identifiers.',
			),
			policyHeading('product-analytics', 'Product analytics'),
			policyParagraph(
				'We use PostHog to understand how the website and product are used. This includes pages viewed, signed-in account identifiers, and product events such as how often investigations are launched and how many recordings are created. PostHog may also capture session recordings of the Rasputin web app so we can debug the product. That is separate from the production execution recordings captured by the SDK. We do not use analytics for advertising. See ',
				policyLink(POSTHOG_PRIVACY, "PostHog's privacy policy"),
				'.',
			),
			policyHeading('communications', 'Communications'),
			policyParagraph(
				'If you email us or submit in-product feedback, we keep what you send so we can respond.',
			),
			policyHeading('device-and-log-data', 'Device and log data'),
			policyParagraph(
				'When you visit the site or use the product, we and our providers may log IP address, browser and device type, pages viewed, timestamps, and diagnostic details needed to operate and secure the service. We use cookies and similar storage for sign-in, preferences, and analytics.',
			),
		],
	},
	{
		id: 'how-we-use-your-information',
		label: 'How we use your information',
		blocks: [
			policyParagraph('We use personal information to:'),
			policyList(
				['Provide, maintain, and improve Rasputin;'],
				['Authenticate you and manage organizations, projects, and billing;'],
				['Process telemetry and run investigations you request;'],
				['Respond to support requests and feedback;'],
				['Monitor reliability, prevent abuse, and investigate security incidents;'],
				[
					'Send operational alerts to our internal Slack, such as new sign-ups, errors, and MCP feedback;',
				],
				['Comply with law and enforce the terms that govern the service.'],
			),
			policyParagraph(
				'We do not use your telemetry, source code, prompts, or recordings to train AI models. LLM providers we call for investigations and error grouping operate under zero data retention: they do not train on your content and do not keep it after the request.',
			),
			policyParagraph(
				'We do not sell personal information or share it for cross-context behavioral or targeted advertising.',
			),
		],
	},
	{
		id: 'how-we-share-your-information',
		label: 'How we share your information',
		blocks: [
			policyParagraph(
				'We share personal information with the providers needed to run Rasputin, and with services you choose to connect.',
			),
			policyHeading('providers-you-choose', 'Providers you choose'),
			policyParagraph(
				'At your direction, we send information to GitHub, Slack, Discord, MCP clients, and optional toolkits so those features can work. Those providers process data under their own terms and privacy policies.',
			),
			policyHeading('service-providers', 'Service providers'),
			policyParagraph(
				'These companies process information for us in order to provide the service:',
			),
			policyList(
				[policyLink(FLY_PRIVACY, 'Fly.io'), ' hosts the cloud application in Frankfurt.'],
				[
					policyLink(NEON_PRIVACY, 'Neon'),
					' provides the database and object storage. Both are hosted in the EU (Frankfurt).',
				],
				[policyLink(STRIPE_PRIVACY, 'Stripe'), ' processes payments.'],
				[
					policyLink(RESEND_PRIVACY, 'Resend'),
					' sends transactional email, such as sign-in codes and invitations.',
				],
				[
					policyLink(POSTHOG_PRIVACY, 'PostHog'),
					' receives product analytics. Analytics are sent to PostHog in the EU.',
				],
				[
					policyLink(SLACK_PRIVACY, 'Slack'),
					' delivers optional customer alerts and our internal operational alerts.',
				],
				[
					policyLink(GITHUB_PRIVACY, 'GitHub'),
					' provides optional sign-in and repository access you grant.',
				],
				[policyLink(GOOGLE_PRIVACY, 'Google'), ' provides optional sign-in.'],
			),
			policyParagraph(
				'Investigations and error grouping also call third-party LLM APIs (including OpenAI, Google, Azure, and TypeSafe AI) under zero data retention.',
			),
			policyHeading('legal-and-safety', 'Legal and safety'),
			policyParagraph(
				'We may disclose information if we believe in good faith that it is necessary to comply with law, protect Rasputin or our users, or prevent fraud or abuse. We may also share information in connection with a merger, acquisition, or similar transaction.',
			),
		],
	},
	{
		id: 'your-choices-and-rights',
		label: 'Your choices and rights',
		blocks: [
			policyParagraph(
				'You can update your account, leave an organization, disconnect integrations, and configure what the SDK records and redacts. You can use browser settings to block or delete cookies; some parts of the product may not work if you do.',
			),
			policyParagraph(
				'Depending on where you live, you may have rights to access, correct, delete, or export your personal information, or to object to certain processing. Email ',
				{ type: 'email' },
				' from the address on your account. We may need to verify your identity. We do not currently respond to browser Do Not Track signals.',
			),
		],
	},
	{
		id: 'retention',
		label: 'Retention',
		blocks: [
			policyParagraph(
				`Cloud execution recordings are retained for ${FREE_PLAN.recordingRetentionDays}, ${PRO_PLAN.recordingRetentionDays}, or ${SCALE_PLAN.recordingRetentionDays} days depending on your plan (${FREE_PLAN.displayName}, ${PRO_PLAN.displayName}, and ${SCALE_PLAN.displayName}). Minute-level and daily metrics follow separate windows on the same plans.`,
			),
			policyParagraph(
				'Account and billing records are retained separately: we keep them while your account is active, and afterwards as needed to prevent abuse, resolve disputes, and meet tax and other legal requirements. You can delete projects or your account. Some records may remain in backups for a limited time.',
			),
		],
	},
	{
		id: 'security',
		label: 'Security',
		blocks: [
			policyParagraph(
				'We use administrative and technical safeguards designed to protect personal information, including TLS in transit, organization isolation, and redaction of common secrets. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.',
			),
		],
	},
	{
		id: 'international-transfers',
		label: 'International transfers',
		blocks: [
			policyParagraph(
				'Rasputin is offered from the United States and the European Union. Personal information may be processed in the EU, the United States, and other countries where we or our providers operate. Application data in Neon (database and object storage) is stored in the EU (Frankfurt). Some providers, including GitHub, Stripe, and LLM APIs, may process data in the United States.',
			),
		],
	},
	{
		id: 'updates',
		label: 'Updates',
		blocks: [
			policyParagraph(
				'We may update this policy from time to time. If we make material changes, we will post the revised policy at this URL, update the last-updated date above, and provide any additional notice required by law. Changes take effect when the revised policy is posted.',
			),
		],
	},
	{
		id: 'contact',
		label: 'Contact',
		blocks: [
			policyParagraph(
				'If you have questions about this policy or want to request access, correction, or deletion of your personal information, email ',
				{ type: 'email' },
				'.',
			),
		],
	},
];

export const privacyPolicyToc: OnThisPageItem[] = privacyPolicySections.map((section) => ({
	id: section.id,
	label: section.label,
	depth: 0,
}));
