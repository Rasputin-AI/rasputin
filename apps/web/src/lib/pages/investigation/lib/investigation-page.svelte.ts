import type { InvestigationDetailSchema } from '~core/data-types';
import { fetchInvestigation } from './fetch-investigation';
import { createInvestigationChanges } from './investigation-changes.svelte';
import { createInvestigationConversation } from './investigation-conversation.svelte';
import { createInvestigationPullRequest } from './investigation-pull-request.svelte';
import { isInitialInvestigation } from './is-initial-investigation';

export const createInvestigationPage = (
	investigationId: string,
	scope: { projectId: string; errorGroupId: string },
) => {
	let investigation = $state.raw<InvestigationDetailSchema | null>(null);
	let error = $state<string | null>(null);
	let disposed = false;

	const changes = createInvestigationChanges(investigationId);
	const conversation = createInvestigationConversation(investigationId, () => void refresh());
	const pullRequest = createInvestigationPullRequest(
		investigationId,
		() => investigation,
		() => changes,
		() => conversation.session?.readOnly ?? true,
		({ prNumber, prUrl, prRevisionId }) => {
			if (!disposed && investigation) {
				investigation = {
					...investigation,
					fix_pr_number: prNumber,
					fix_pr_url: prUrl,
					fix_pr_revision_id: prRevisionId,
				};
			}
		},
	);

	const loading = $derived(
		!error && (!investigation || !conversation.state.ready || !changes.state.ready),
	);

	const applyInvestigation = (next: InvestigationDetailSchema) => {
		investigation = next;
		conversation.updateInvestigation(
			isInitialInvestigation(next),
			next.error_group.resolution_state === 'resolved',
		);
	};

	const refresh = async () => {
		if (disposed) return;

		const pending = changes.refresh();
		const next = await fetchInvestigation(investigationId).catch(() => null);
		if (!disposed && next?.investigation) applyInvestigation(next.investigation);
		await pending;
	};

	const load = async () => {
		try {
			const next = await fetchInvestigation(investigationId);
			if (disposed) return;

			if (!next.investigation) {
				error = next.errorMessage ?? 'Failed to fetch investigation';
				return;
			}
			if (
				next.investigation.project_id !== scope.projectId ||
				next.investigation.error_group.id !== scope.errorGroupId
			) {
				error = 'Investigation not found for this error.';
				return;
			}

			applyInvestigation(next.investigation);
			void conversation.refresh();
			void changes.refresh();
		} catch {
			if (!disposed) error = 'Failed to fetch investigation';
		}
	};

	const dispose = () => {
		disposed = true;
		conversation.dispose();
		changes.dispose();
	};

	return {
		pullRequest,
		get investigation() {
			return investigation;
		},
		get conversation() {
			return conversation;
		},
		get changes() {
			return changes;
		},
		get loading() {
			return loading;
		},
		get error() {
			return error;
		},
		load,
		dispose,
	};
};
