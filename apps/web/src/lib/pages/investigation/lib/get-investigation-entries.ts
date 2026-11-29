import type { InvestigationSessionSchema } from '~core/data-types';
import { groupInvestigationMessages } from './group-investigation-messages';

export const getInvestigationEntries = (session: InvestigationSessionSchema | null) => {
	return groupInvestigationMessages(session?.messages ?? [], session?.revisions ?? []);
};
