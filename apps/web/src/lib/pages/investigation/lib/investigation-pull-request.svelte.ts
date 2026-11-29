import { api } from '~api';
import type { InvestigationDetailSchema } from '~core/data-types';
import { canPublishInvestigationFixPr } from '~core/lib/resolution';
import type { InvestigationChanges } from './investigation-changes.svelte';

export type PublishedInvestigationPr = { prNumber: number; prUrl: string; prRevisionId: string };
export type InvestigationPullRequest = ReturnType<typeof createInvestigationPullRequest>;

export const createInvestigationPullRequest = (
	investigationId: string,
	getInvestigation: () => InvestigationDetailSchema | null,
	getChanges: () => InvestigationChanges | null,
	isReadOnly: () => boolean,
	onPublished: (result: PublishedInvestigationPr) => void,
) => {
	const state = $state({ publishing: false, error: null as string | null });
	const investigation = $derived(getInvestigation());
	const changes = $derived(getChanges());

	const available = $derived(
		!isReadOnly() &&
			!!investigation?.github_repo_full_name &&
			!!changes?.revisionId &&
			!changes.state.error &&
			investigation.fix_pr_revision_id !== changes.revisionId &&
			investigation.error_group.resolution_state !== 'resolved' &&
			canPublishInvestigationFixPr({
				status: investigation.status,
				fixPrNumber: investigation.fix_pr_number,
				hasCodeFixPatch: changes.hasChanges,
				confidence: investigation.confidence,
				remediationType: investigation.remediation_type,
			}),
	);

	const publish = async () => {
		const revisionId = changes?.revisionId;
		if (!available || !revisionId || state.publishing) return;

		state.publishing = true;
		state.error = null;

		try {
			const { data, error } = await api
				.investigations({ investigationId })
				.fixPr.post({ revisionId });

			if (error || !data) throw new Error(error?.value.message ?? 'Could not publish the fix.');

			const { prNumber, prUrl, prRevisionId } = data.payload;
			if (!prNumber || !prUrl || !prRevisionId) throw new Error(data.payload.message);

			onPublished({ prNumber, prUrl, prRevisionId });
		} catch (error) {
			state.error = error instanceof Error ? error.message : 'Could not publish the fix.';
		} finally {
			state.publishing = false;
		}
	};

	return {
		state,
		get available() {
			return available;
		},
		get prNumber() {
			return investigation?.fix_pr_number ?? null;
		},
		get prUrl() {
			return investigation?.fix_pr_url ?? null;
		},
		publish,
	};
};
