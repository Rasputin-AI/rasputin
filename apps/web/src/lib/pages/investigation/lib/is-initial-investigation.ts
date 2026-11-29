import type { InvestigationDetailSchema } from '~core/data-types';

export const isInitialInvestigation = ({ status }: InvestigationDetailSchema) => {
	return status === 'pending' || status === 'running';
};
