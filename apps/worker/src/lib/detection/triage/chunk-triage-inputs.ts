import { estimateJsonTokens, TOKEN_BUDGET_HEADROOM } from '~core/lib/split-at-token-budget';
import { JEV_CONTEXT_WINDOW_TOKENS } from '../config/detection-config';
import { buildTriageJevQuestions } from './triage-prompt';
import type { TriageModelInput } from './triage-verdict-types';

const JEV_EVALUATE_TOKEN_LIMIT = Math.floor(
	JEV_CONTEXT_WINDOW_TOKENS * (1 - TOKEN_BUDGET_HEADROOM),
);

const jevEvaluatePayload = (groups: readonly TriageModelInput[]) => ({
	state: { groups },
	questions: buildTriageJevQuestions(groups),
});

export const estimateJevTriageTokens = (inputs: readonly TriageModelInput[]): number => {
	return estimateJsonTokens(jevEvaluatePayload(inputs));
};

export const chunkTriageInputs = (inputs: TriageModelInput[]): TriageModelInput[][] => {
	const chunks: TriageModelInput[][] = [];
	let current: TriageModelInput[] = [];

	for (const input of inputs) {
		const next = [...current, input];
		if (current.length > 0 && estimateJevTriageTokens(next) > JEV_EVALUATE_TOKEN_LIMIT) {
			chunks.push(current);
			current = [input];
			continue;
		}
		current = next;
	}

	if (current.length > 0) chunks.push(current);
	return chunks;
};
