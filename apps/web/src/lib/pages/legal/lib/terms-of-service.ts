import type { OnThisPageItem } from '$lib/shared/on-this-page/on-this-page-item';
import { ROUTES } from '~core/constants';
import {
	type PolicyDate,
	type PolicySection,
	policyLink,
	policyList,
	policyParagraph,
} from './legal-policy';

const APACHE_LICENSE = 'https://www.apache.org/licenses/LICENSE-2.0';

export const TERMS_OF_SERVICE_CREATED_ON: PolicyDate = {
	iso: '2026-11-28',
	label: 'November 28, 2026',
};

export const TERMS_OF_SERVICE_UPDATED_ON: PolicyDate = TERMS_OF_SERVICE_CREATED_ON;

export const TERMS_OF_SERVICE_DESCRIPTION =
	'These terms govern your use of the hosted Rasputin product and website.';

export const termsOfServiceSections: PolicySection[] = [
	{
		id: 'introduction',
		label: 'Introduction',
		blocks: [
			policyParagraph(
				'These Terms of Service (the “Terms”) are a binding agreement between you and Rasputin AI (“Rasputin,” “we,” “us”). They govern your use of the hosted Rasputin product at rasputinai.dev, and our website and documentation (together, the “Services”).',
			),
			policyParagraph(
				'If you run Rasputin on your own infrastructure, these Terms cover the website and any cloud features you use. Your self-hosted instance is yours to operate, subject to the applicable open-source license.',
			),
			policyParagraph(
				'By accessing or using the Services, you agree to these Terms. If you use them for an organization, you represent that you have authority to bind that organization, and “you” includes the organization. If you do not agree, do not use the Services.',
			),
		],
	},
	{
		id: 'accounts',
		label: 'Accounts',
		blocks: [
			policyParagraph(
				'You agree to provide accurate account information, keep your credentials secure, and notify us if you suspect unauthorized access. You are responsible for activity on your account, except to the extent caused by our failure to use reasonable security measures.',
			),
			policyParagraph(
				'You may not share credentials in a way that compromises the Services, impersonate another person, or create accounts through unauthorized automated means.',
			),
		],
	},
	{
		id: 'your-data',
		label: 'Your data',
		blocks: [
			policyParagraph(
				'You retain the rights you have in telemetry, execution recordings, source snippets, prompts, organization content, and other material you submit (“Customer Data”).',
			),
			policyParagraph(
				'You grant us a limited license to host, process, and display Customer Data only as needed to provide, secure, and operate the Services. We do not use Customer Data to train AI models.',
			),
			policyParagraph(
				'You control what the SDK records. You represent that you have the rights needed to send Customer Data to us, including any personal information in telemetry.',
			),
		],
	},
	{
		id: 'our-services',
		label: 'Our services',
		blocks: [
			policyParagraph(
				'We and our licensors own the hosted Services, branding, and documentation, excluding Customer Data and third-party materials. These Terms do not transfer ownership of either party’s intellectual property.',
			),
			policyParagraph(
				'Portions of Rasputin are available as open-source software under the ',
				policyLink(APACHE_LICENSE, 'Apache License 2.0'),
				'. That license governs that source code. These Terms govern the hosted Services and do not limit rights granted by an applicable open-source license.',
			),
			policyParagraph(
				'Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable right to access and use the hosted Services for lawful internal business purposes.',
			),
		],
	},
	{
		id: 'acceptable-use',
		label: 'Acceptable use',
		blocks: [
			policyParagraph('You may not use the Services to:'),
			policyList(
				['Violate applicable law or another person’s rights;'],
				['Send data you do not have the right to send;'],
				[
					'Probe, attack, disrupt, or gain unauthorized access to the Services or another system, except in authorized security research;',
				],
				['Bypass rate limits, access controls, security measures, or usage restrictions;'],
				['Interfere with other users or place an unreasonable load on the Services;'],
				['Use the Services to facilitate fraud, harassment, abuse, or deceptive conduct; or'],
				['Misrepresent that output from Rasputin was reviewed, approved, or guaranteed by us.'],
			),
			policyParagraph(
				'We may investigate suspected violations and take action reasonably needed to protect users and the Services.',
			),
		],
	},
	{
		id: 'billing',
		label: 'Billing',
		blocks: [
			policyParagraph(
				'The Services include a free plan and paid plans billed through Stripe. Current plan details are on the ',
				policyLink(ROUTES.web.pricing, 'pricing page'),
				'. Usage credits, recording limits, and storage overage are charged as shown in the product.',
			),
			policyParagraph(
				'You can cancel a paid plan at any time. Cancellation takes effect at the end of the current billing period. We do not refund the current period except where required by law. Downgrading or canceling may delete recordings and metrics that exceed the new plan’s retention.',
			),
			policyParagraph(
				'You are responsible for applicable taxes. We may suspend access if payment fails.',
			),
		],
	},
	{
		id: 'availability',
		label: 'Availability',
		blocks: [
			policyParagraph(
				'We may add, change, suspend, or discontinue features. We aim to give reasonable notice when a change materially reduces a paid feature, but security, legal, or reliability changes may take effect immediately. The Services may be unavailable because of maintenance, provider outages, or events outside our control.',
			),
		],
	},
	{
		id: 'privacy',
		label: 'Privacy',
		blocks: [
			policyParagraph(
				'Our ',
				policyLink(ROUTES.web.privacyPolicy, 'Privacy Policy'),
				' explains how we collect, use, and share personal information. Third-party providers process information under their own terms and privacy policies.',
			),
		],
	},
	{
		id: 'suspension-and-termination',
		label: 'Suspension and termination',
		blocks: [
			policyParagraph(
				'You may stop using the Services at any time and may request deletion of an account as described in the Privacy Policy.',
			),
			policyParagraph(
				'We may suspend or terminate access if we reasonably believe you materially violated these Terms, created a security or legal risk, failed to pay an applicable fee, or used the Services in a way that could harm other users. When practicable, we will give notice. We may act immediately where needed to prevent harm or comply with law.',
			),
			policyParagraph(
				'Provisions that by their nature should survive termination, including ownership, disclaimers, limitations of liability, and indemnification, will survive.',
			),
		],
	},
	{
		id: 'disclaimers',
		label: 'Disclaimers',
		blocks: [
			policyParagraph(
				'To the maximum extent permitted by law, the Services are provided “as is” and “as available,” without warranties of any kind, including merchantability, fitness for a particular purpose, title, and non-infringement.',
			),
			policyParagraph(
				'Investigations, error grouping, and other AI features can produce incorrect, incomplete, or harmful output. Recordings may be sampled or incomplete. You are responsible for reviewing output, proposed fixes, and other actions before relying on them. We do not warrant that the Services will be uninterrupted, secure, accurate, or error-free.',
			),
		],
	},
	{
		id: 'limitation-of-liability',
		label: 'Limitation of liability',
		blocks: [
			policyParagraph(
				'To the maximum extent permitted by law, Rasputin and its affiliates, officers, employees, and licensors will not be liable for indirect, incidental, special, consequential, or punitive damages, or for lost profits, revenue, data, or business, arising from the Services or these Terms.',
			),
			policyParagraph(
				'To the maximum extent permitted by law, our aggregate liability for all claims arising from the Services or these Terms will not exceed the greater of US $100 or the amount you paid us for the Services during the 12 months before the claim. These limitations do not apply to liability that cannot lawfully be limited.',
			),
		],
	},
	{
		id: 'indemnification',
		label: 'Indemnification',
		blocks: [
			policyParagraph(
				'To the extent permitted by law, you will defend and indemnify Rasputin from third-party claims arising from your Customer Data, your use of the Services in violation of these Terms or law, or your infringement of another person’s rights.',
			),
		],
	},
	{
		id: 'third-party-services',
		label: 'Third-party services',
		blocks: [
			policyParagraph(
				'The Services may connect to third-party providers such as GitHub, Stripe, Slack, identity providers, and LLM APIs. Your use of those services is governed by their terms. We do not control them and are not responsible for their content, security, availability, or data practices.',
			),
		],
	},
	{
		id: 'feedback',
		label: 'Feedback',
		blocks: [
			policyParagraph(
				'If you send us ideas or other feedback, you grant us a perpetual, irrevocable, worldwide, royalty-free right to use it without restriction or compensation. This does not transfer ownership of your Customer Data.',
			),
		],
	},
	{
		id: 'changes',
		label: 'Changes',
		blocks: [
			policyParagraph(
				'We may update these Terms from time to time. We will post the revised Terms at this URL and update the last-updated date above. If a change materially affects your rights, we will provide additional notice when reasonably practicable. Continued use after the effective date means you accept the updated Terms.',
			),
			policyParagraph(
				'These Terms are the entire agreement between you and us regarding the Services. If a provision is unenforceable, the rest remains in effect. Our failure to enforce a provision is not a waiver.',
			),
		],
	},
	{
		id: 'contact',
		label: 'Contact',
		blocks: [
			policyParagraph('If you have questions about these Terms, email ', { type: 'email' }, '.'),
		],
	},
];

export const termsOfServiceToc: OnThisPageItem[] = termsOfServiceSections.map((section) => ({
	id: section.id,
	label: section.label,
	depth: 0,
}));
