import type {
	ErrorGroupDetailSchema,
	ErrorGroupPendingResolutionSchema,
	InvestigationActionResultSchema,
} from '~core/data-types';

export type ErrorGroupActionsProps = {
	group: ErrorGroupDetailSchema;
	launching?: boolean;
	onLaunchInvestigation?: () => void;
	onManualResolveSuccess: (input: { result: InvestigationActionResultSchema }) => void;
	onPendingResolutionSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
	onMarkAsNoiseSuccess: (input: { result: InvestigationActionResultSchema }) => void;
};
