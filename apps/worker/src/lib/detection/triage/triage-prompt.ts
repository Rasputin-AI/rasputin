import type { TriageModelInput } from './triage-verdict-types';

type ChoiceQuestion = {
	type: 'choice';
	instructions: string;
	criteria: Record<string, string>;
};

const CLASSIFICATION_CRITERIA = {
	valid: 'Real application failure or production signal.',
	noise: 'Bot/scanner traffic, browser-extension errors, or a one-off transient network blip.',
} as const;

const SEVERITY_CRITERIA = {
	critical: 'Payments, auth, data-write, or likely user-facing breakage.',
	normal: 'Typical application error that should be investigated.',
	low: 'Cosmetic, logging, or low-impact issue.',
} as const;

export const buildTriageJevQuestions = (
	inputs: readonly TriageModelInput[],
): Record<string, ChoiceQuestion> => {
	const questions: Record<string, ChoiceQuestion> = {};

	for (const [index, input] of inputs.entries()) {
		questions[`c${index}`] = {
			type: 'choice',
			instructions: `Classify groups[${index}] (id ${input.group_id}) as valid production signal or noise. Similar missing-file errors in this batch are one scanner wave, not distinct bugs. When unsure, pick valid — a wrong valid costs one investigation; a wrong noise delays a real error.`,
			criteria: { ...CLASSIFICATION_CRITERIA },
		};
		questions[`s${index}`] = {
			type: 'choice',
			instructions: `What severity should groups[${index}] (id ${input.group_id}) have? Payments, auth, and data-write paths lean critical; cosmetic and logging errors lean low.`,
			criteria: { ...SEVERITY_CRITERIA },
		};
	}

	return questions;
};

export const HEADLINE_SYSTEM_PROMPT = `You write one-line headlines for production error groups.

Output ONLY a JSON array. Each element must match this schema:
{
  "group_id": string,
  "headline": string
}

Rules:
- Return one element per input group_id.
- headline: one line, at most 80 characters. Name the failure a tired engineer would scan in a list. Never paste JSON, stack traces, or payload dumps. Never mention how many times it occurred — that count changes and is shown elsewhere.`;
