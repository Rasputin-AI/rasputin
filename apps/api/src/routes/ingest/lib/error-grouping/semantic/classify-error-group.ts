import { logger } from '~core/logger';
import { TypeSafeAi } from '~integrations/server';
import { INGEST_GROUPING_JEV_TIMEOUT_MS } from '../constants';
import type { ErrorGroupCandidate } from './find-error-group-candidates';

type ClassifyEvaluate = (input: {
	state: { description: string };
	questions: {
		match: {
			type: 'choice';
			instructions: string;
			criteria: Record<string, string>;
		};
	};
	abortSignal?: AbortSignal;
}) => Promise<{
	answers: {
		match?: {
			type: string;
			choice?: string;
			probabilities?: Record<string, number>;
		};
	};
	inputTokens: number | null;
	outputTokens: number | null;
}>;

export class GroupingClassifyError extends Error {
	readonly statusCode = 500;

	constructor(message: string) {
		super(message);
		this.name = 'GroupingClassifyError';
	}
}

export type ClassifyErrorGroupResult = {
	errorGroupId: string | null;
	inputTokens: number;
	outputTokens: number;
};

const candidateKey = (index: number): string => `g${index}`;

const isAmbiguous = (probabilities: Record<string, number> | undefined): boolean => {
	if (probabilities === undefined) return false;
	const ranked = Object.values(probabilities).sort((a, b) => b - a);
	const top = ranked[0];
	const second = ranked[1];
	if (top === undefined || second === undefined) return false;
	return top < 0.7 && second > 0.25 && top - second < 0.15;
};

export const classifyErrorGroup = async (input: {
	description: string;
	candidates: ErrorGroupCandidate[];
	contextId: string;
	evaluate?: ClassifyEvaluate;
}): Promise<ClassifyErrorGroupResult> => {
	const evaluate: ClassifyEvaluate = input.evaluate ?? ((args) => TypeSafeAi.evaluate(args));
	const criteria: Record<string, string> = {
		none: 'A new distinct failure. Use this when no candidate is the same actionable bug. Same error type on a different route, field, or code path is none.',
	};
	for (const [index, candidate] of input.candidates.entries()) {
		criteria[candidateKey(index)] = candidate.description;
	}

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), INGEST_GROUPING_JEV_TIMEOUT_MS);
	try {
		const result = await evaluate({
			state: { description: input.description },
			questions: {
				match: {
					type: 'choice',
					instructions:
						'Which candidate is the same actionable failure as description? Pick exactly one. Prefer none over merging distinct bugs.',
					criteria,
				},
			},
			abortSignal: controller.signal,
		});

		const answer = result.answers.match;
		if (answer === undefined || answer.type !== 'choice') {
			throw new GroupingClassifyError('Grouping classify returned a malformed answer');
		}
		const choice = answer.choice;
		if (choice === undefined || !(choice in criteria)) {
			throw new GroupingClassifyError('Grouping classify returned an unknown choice');
		}
		if (isAmbiguous(answer.probabilities)) {
			logger.info('semantic grouping step 5/5 classify ambiguous', input.contextId, {
				choice,
				candidateCount: input.candidates.length,
			});
			return {
				errorGroupId: null,
				inputTokens: result.inputTokens ?? 0,
				outputTokens: result.outputTokens ?? 0,
			};
		}
		if (choice === 'none') {
			logger.info('semantic grouping step 5/5 classify none', input.contextId, {
				candidateCount: input.candidates.length,
			});
			return {
				errorGroupId: null,
				inputTokens: result.inputTokens ?? 0,
				outputTokens: result.outputTokens ?? 0,
			};
		}

		const index = Number(choice.slice(1));
		const matched = input.candidates[index];
		if (matched === undefined) {
			throw new GroupingClassifyError('Grouping classify returned an unknown candidate');
		}

		return {
			errorGroupId: matched.errorGroupId,
			inputTokens: result.inputTokens ?? 0,
			outputTokens: result.outputTokens ?? 0,
		};
	} catch (error) {
		if (error instanceof GroupingClassifyError) throw error;
		throw new GroupingClassifyError(
			error instanceof Error ? error.message : 'Grouping classify failed',
		);
	} finally {
		clearTimeout(timeout);
	}
};
