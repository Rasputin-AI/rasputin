import type { InvestigationSessionSchema } from '~core/data-types';

export const investigationWorkingMessage = (input: {
	workspaceReady: boolean;
	waiting: boolean;
	loading: boolean;
	status: InvestigationSessionSchema['status'] | undefined;
}): string | undefined => {
	if (!input.workspaceReady && input.waiting) return 'Preparing the investigation workspace…';
	if (input.loading) return 'Reconnecting to the investigation…';
	if (input.status?.type === 'retry') return input.status.message;
};
