import { onMount } from 'svelte';
import { handleBillingBlock } from '$lib/shared/billing';
import type { ErrorGroupDetailSchema } from '~core/data-types/error-group-detail';
import type { InvestigationActionResultSchema } from '~core/data-types/investigation-action-result';
import type { Environment } from '~db/schemas/schema-primitives';
import { toasts } from '~ui/lib/toasts';
import { fetchErrorGroup } from './fetch-error-group';
import { canLaunchInvestigation } from './format-error-group-history';
import { launchInvestigation } from './launch-investigation';

type ErrorGroupSelection = {
	projectId: string;
	errorGroupId: string;
	environment: Environment;
};

export const createErrorGroupPage = (
	getSelection: () => ErrorGroupSelection,
	getOrganizationId: () => string | undefined,
	removeFromList: (errorGroupId: string) => void,
) => {
	let loading = $state(true);
	let launching = $state(false);
	let group = $state.raw<ErrorGroupDetailSchema | null>(null);
	let errorMessage = $state<string | null>(null);
	let resolveFeedback = $state<string | null>(null);
	let requestId = 0;
	let disposed = false;

	const refresh = async () => {
		if (disposed) return;

		const { projectId, errorGroupId, environment } = getSelection();
		const request = ++requestId;
		try {
			const result = await fetchErrorGroup(errorGroupId, environment);
			if (request !== requestId) return;

			group = result.errorGroup?.project_id === projectId ? result.errorGroup : null;
			errorMessage = group ? null : (result.errorMessage ?? 'Error group not found');
		} catch (error) {
			if (request !== requestId) return;

			group = null;
			errorMessage = error instanceof Error ? error.message : 'Failed to fetch error';
		} finally {
			if (request === requestId) loading = false;
		}
	};

	onMount(() => {
		void refresh();
		return () => {
			disposed = true;
			requestId++;
		};
	});

	const onLaunchInvestigation = async () => {
		if (!group || launching || !canLaunchInvestigation(group)) return;

		launching = true;
		resolveFeedback = null;
		try {
			const result = await launchInvestigation(group.id);
			if (disposed) return;

			if (result.success) {
				await refresh();
			} else if (result.billingCode) {
				handleBillingBlock({
					code: result.billingCode,
					message: result.errorMessage,
					organizationId: getOrganizationId(),
				});
			} else {
				toasts.error(result.errorMessage ?? 'Failed to launch investigation');
			}
		} catch (error) {
			if (!disposed) {
				toasts.error(error instanceof Error ? error.message : 'Failed to launch investigation');
			}
		} finally {
			launching = false;
		}
	};

	return {
		get loading() {
			return loading;
		},
		get launching() {
			return launching;
		},
		get group() {
			return group;
		},
		get errorMessage() {
			return errorMessage;
		},
		get resolveFeedback() {
			return resolveFeedback;
		},
		onLaunchInvestigation,
		onManualResolveSuccess: ({ result }: { result: InvestigationActionResultSchema }) => {
			resolveFeedback = result.message;
			if (result.stateChanged && group) removeFromList(group.id);
			void refresh();
		},
		onPendingResolutionSuccess: () => {
			resolveFeedback = null;
			void refresh();
		},
	};
};
