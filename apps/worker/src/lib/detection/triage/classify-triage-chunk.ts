import { logger } from '~core/logger';
import type { ErrorGroupClassification, ErrorGroupSeverity } from '~db/schemas';
import { TypeSafeAi } from '~integrations/server';
import { TRIAGE_JEV_TIMEOUT_MS } from '../config/detection-config';
import { buildTriageJevQuestions } from './triage-prompt';
import type { TriageClassification, TriageModelInput } from './triage-verdict-types';

type ChoiceAnswer = {
	type: string;
	choice?: string;
	probabilities?: Record<string, number>;
};

const parseClassification = (value: string, groupId: string): ErrorGroupClassification => {
	if (value === 'valid' || value === 'noise') return value;
	throw new Error(`Triage classify returned an unknown classification for ${groupId}`);
};

const parseSeverity = (value: string, groupId: string): ErrorGroupSeverity => {
	if (value === 'critical' || value === 'normal' || value === 'low') return value;
	throw new Error(`Triage classify returned an unknown severity for ${groupId}`);
};

const isAmbiguous = (probabilities: Record<string, number> | undefined): boolean => {
	if (probabilities === undefined) return false;

	const ranked = Object.values(probabilities).sort((a, b) => b - a);
	const top = ranked[0];
	const second = ranked[1];

	if (top === undefined || second === undefined) return false;

	return top < 0.7 && second > 0.25 && top - second < 0.15;
};

const readChoice = (answers: Record<string, ChoiceAnswer | undefined>, key: string): string => {
	const answer = answers[key];

	if (answer === undefined || answer.type !== 'choice' || answer.choice === undefined) {
		throw new Error(`Triage classify returned a malformed answer for ${key}`);
	}

	return answer.choice;
};

export const classifyTriageChunk = async (
	inputs: TriageModelInput[],
	contextId: string,
): Promise<{
	classifications: TriageClassification[];
	inputTokens: number;
	outputTokens: number;
}> => {
	const questions = buildTriageJevQuestions(inputs);
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), TRIAGE_JEV_TIMEOUT_MS);

	try {
		const result = await TypeSafeAi.evaluate({
			state: { groups: inputs },
			questions,
			abortSignal: controller.signal,
		});

		const classifications = inputs.map((input, index): TriageClassification => {
			const classKey = `c${index}`;
			const classAnswer = result.answers[classKey];

			const classificationChoice = parseClassification(
				readChoice(result.answers, classKey),
				input.group_id,
			);

			const classification =
				classificationChoice === 'noise' && isAmbiguous(classAnswer?.probabilities)
					? 'valid'
					: classificationChoice;

			return {
				group_id: input.group_id,
				classification,
				severity: parseSeverity(readChoice(result.answers, `s${index}`), input.group_id),
			};
		});

		logger.debug('Classified triage chunk', contextId, {
			groupCount: classifications.length,
		});

		return {
			classifications,
			inputTokens: result.inputTokens ?? 0,
			outputTokens: result.outputTokens ?? 0,
		};
	} finally {
		clearTimeout(timeout);
	}
};
