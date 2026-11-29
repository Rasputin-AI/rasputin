import { buildRasputinFixMarker } from '~core/constants';
import { buildInvestigationUrl, jsonErrorMessage } from '~core/lib';
import { truncate } from '~utils/string';

const summaryLine = (summary: string): string => summary.trim().replace(/\s+/g, ' ');

const formatErrorMessage = (message: string): string => {
	const json = jsonErrorMessage(message);
	if (!json) return message;

	return `\`\`\`json\n${json.pretty}\n\`\`\``;
};

export const formatInvestigationFixPrBody = (input: {
	investigationId: string;
	errorMessage: string;
	patchSummary: string;
}): string => {
	return [
		`**Error**\n\n${formatErrorMessage(input.errorMessage)}`,
		summaryLine(input.patchSummary),
		`[View investigation in Rasputin](${buildInvestigationUrl(input.investigationId)})`,
		buildRasputinFixMarker(input.investigationId),
	].join('\n\n');
};

export const buildInvestigationFixCommitMessage = (input: {
	investigationId: string;
	summary: string;
}): string => {
	return `fix: ${truncate(summaryLine(input.summary), 200)}

${buildRasputinFixMarker(input.investigationId)}`;
};

export const buildInvestigationFixPrTitle = (input: { investigationId: string }): string => {
	return buildRasputinFixMarker(input.investigationId);
};
