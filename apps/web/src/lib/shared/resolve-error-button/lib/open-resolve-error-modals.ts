import {
	ManualResolveConfirmModal,
	PendingResolutionCommitModal,
	PendingResolutionNextReleaseModal,
} from '$lib/shared/modals';
import type {
	ErrorGroupPendingResolutionSchema,
	InvestigationActionResultSchema,
} from '~core/data-types';
import { modals } from '~ui/lib/modals';

type OpenResolveErrorModalsInput = {
	errorGroupId: string;
	onManualResolveSuccess: (input: { result: InvestigationActionResultSchema }) => void;
	onPendingResolutionSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
};

export const openManualResolveModal = (input: OpenResolveErrorModalsInput): void => {
	modals.show({
		title: 'Manually resolve',
		component: ManualResolveConfirmModal,
		componentProps: {
			errorGroupId: input.errorGroupId,
			onSuccess: input.onManualResolveSuccess,
		},
	});
};

export const openPendingResolutionCommitModal = (input: OpenResolveErrorModalsInput): void => {
	modals.show({
		title: 'Resolve by commit',
		component: PendingResolutionCommitModal,
		componentProps: {
			errorGroupId: input.errorGroupId,
			onSuccess: input.onPendingResolutionSuccess,
		},
	});
};

export const openPendingResolutionNextReleaseModal = (input: OpenResolveErrorModalsInput): void => {
	modals.show({
		title: 'Resolve in next release',
		component: PendingResolutionNextReleaseModal,
		componentProps: {
			errorGroupId: input.errorGroupId,
			onSuccess: input.onPendingResolutionSuccess,
		},
	});
};
