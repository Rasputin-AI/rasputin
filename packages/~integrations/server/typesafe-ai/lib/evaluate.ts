import {
	type Experimental_EvaluationQuestion,
	type Experimental_EvaluationResult,
	experimental_evaluate,
} from 'ai';
import { getTypeSafeEvaluationModel } from './init-typesafe-ai-client';

type EvaluationState = Parameters<typeof experimental_evaluate>[0]['state'];

export const evaluate = async <
	const QUESTIONS extends Record<string, Experimental_EvaluationQuestion>,
>(input: {
	state: EvaluationState;
	questions: QUESTIONS;
	abortSignal?: AbortSignal;
}): Promise<{
	answers: Experimental_EvaluationResult<QUESTIONS>['answers'];
	inputTokens: number | null;
	outputTokens: number | null;
}> => {
	const result = await experimental_evaluate({
		model: getTypeSafeEvaluationModel(),
		state: input.state,
		questions: input.questions,
		abortSignal: input.abortSignal,
	});

	return {
		answers: result.answers,
		inputTokens: result.usage.inputTokens ?? null,
		outputTokens: result.usage.outputTokens ?? null,
	};
};
