import {
	type ConversationArtifacts,
	type ConversationRevisionSchema,
	conversationFixContentSchema,
	conversationReportContentSchema,
} from '../../../schemas';

type RevisionCandidate = {
	kind: ConversationRevisionSchema['kind'];
	content:
		| ReturnType<typeof conversationReportContentSchema.parse>
		| ReturnType<typeof conversationFixContentSchema.parse>;
	meaningful: boolean;
};

const comparableJson = (value: unknown) => {
	return JSON.stringify(value, (_key, nested: unknown) => {
		if (!nested || typeof nested !== 'object' || Array.isArray(nested)) return nested;
		return Object.fromEntries(
			Object.entries(nested).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)),
		);
	});
};

export const changedRevisionCandidates = (
	latest: ConversationRevisionSchema[],
	artifacts: ConversationArtifacts,
): RevisionCandidate[] => {
	const report = conversationReportContentSchema.parse({ version: 1, report: artifacts.report });
	const fix = conversationFixContentSchema.parse(artifacts.fix);

	const candidates: RevisionCandidate[] = [
		{ kind: 'report', content: report, meaningful: report.report !== null },
		{ kind: 'fix', content: fix, meaningful: !!fix.patch },
	];

	return candidates.filter((candidate) => {
		const previous = latest.find((row) => row.kind === candidate.kind);
		return previous
			? comparableJson(previous.content) !== comparableJson(candidate.content)
			: candidate.meaningful;
	});
};
