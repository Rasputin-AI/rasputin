import type { InvestigationConfidence, InvestigationStatus, RemediationType } from '~db/schemas';

type FixPrInput = {
	status: InvestigationStatus;
	fixPrNumber: number | null;
	hasCodeFixPatch: boolean;
	confidence: InvestigationConfidence | null;
	remediationType: RemediationType | null;
};

export const canPublishInvestigationFixPr = (input: FixPrInput): boolean => {
	if (input.status !== 'completed') return false;
	if ((!input.hasCodeFixPatch && input.fixPrNumber === null) || !input.confidence) return false;
	if (input.remediationType && input.remediationType !== 'code_fix') return false;

	return input.confidence === 'medium' || input.confidence === 'high';
};
