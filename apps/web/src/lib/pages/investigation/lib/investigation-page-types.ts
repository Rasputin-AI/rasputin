import type { InvestigationDetailSchema } from '~core/data-types';

export type FetchInvestigationResponse = {
	investigation: InvestigationDetailSchema | null;
	errorMessage?: string;
	success: boolean;
};
