import type { McpConsentContext } from '~core/data-types';

type ReadyConsent = Extract<McpConsentContext, { type: 'ready' }>;

export const mcpConsentTitle = (name: string | null) =>
	`Connect ${name ?? 'an application'} to Rasputin`;

export const mcpConsentPermissions = (context: ReadyConsent) => {
	const items: { id: 'read' | 'write' | 'offline'; title: string; detail: string }[] = [];

	if (context.canRead) {
		items.push({
			id: 'read',
			title: 'Read',
			detail:
				'Organizations, projects, errors, recordings, investigations, and metrics, including read-only SQL.',
		});
	}

	if (context.canWrite) {
		items.push({
			id: 'write',
			title: 'Write',
			detail: 'Start Capture sessions that record scoped executions from your apps.',
		});
	}

	if (context.continuedAccess) {
		items.push({
			id: 'offline',
			title: 'Stay connected',
			detail: 'Keep this access after you close the app.',
		});
	}

	return items;
};
