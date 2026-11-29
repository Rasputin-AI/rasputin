import { ROUTES } from '~core/constants';

type LandingPageFaqItem = {
	question: string;
	answer: string;
	link?: {
		href: string;
		label: string;
	};
};

export const LANDING_PAGE_FAQ_ITEMS: readonly LandingPageFaqItem[] = [
	{
		question: 'What can I see at the function level?',
		answer:
			'See how often functions run, how long they take, and where errors occur across HTTP requests, background jobs, and other executions.',
	},
	{
		question: 'How do I get started?',
		answer:
			'Create an account, go through onboarding, install the Rasputin SDK and deploy your app.',
		link: {
			href: ROUTES.web.documentation.sdks.root,
			label: 'Install the SDK',
		},
	},
	{
		question: 'Which runtimes are supported?',
		answer: 'Rasputin supports long-running Node.js and Bun servers.',
	},
	{
		question: 'Can I record a production execution on demand?',
		answer:
			'Yes. Once the SDK is installed and deployed, you can start a recording for an upcoming run without adding logs or redeploying. Rasputin also captures runtime data automatically when errors occur.',
	},
	{
		question: 'What gets recorded, and how are sensitive values handled?',
		answer:
			'Recordings include function calls, arguments, return values, and exceptions. Rasputin redacts common secret fields. You can configure additional fields to redact or exclude files from recording.',
		link: {
			href: ROUTES.web.documentation.sdks.node.security.redaction,
			label: 'Redaction',
		},
	},
	{
		question: 'How is the debugging agent different from connecting my own?',
		answer:
			"Rasputin's debugging agent investigates errors in a sandbox and can propose a fix for review. Connecting over MCP lets your own coding agent query metrics and recordings from your editor.",
	},
];
