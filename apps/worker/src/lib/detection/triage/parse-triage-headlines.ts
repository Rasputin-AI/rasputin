import { z } from 'zod';

const triageHeadlineSchema = z.object({
	group_id: z.string().min(1),
	headline: z.string(),
});

const triageHeadlinesSchema = z.array(triageHeadlineSchema);

const extractJsonPayload = (text: string): string => {
	const trimmed = text.trim();
	const closedFence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (closedFence?.[1] !== undefined) return closedFence[1].trim();

	const openFence = trimmed.match(/^```(?:json)?\s*([\s\S]*)$/i);
	if (openFence?.[1] !== undefined) return openFence[1].trim();

	return trimmed;
};

export const parseTriageHeadlines = (text: string): Map<string, string> => {
	const parsed = triageHeadlinesSchema.parse(JSON.parse(extractJsonPayload(text)) as unknown);
	return new Map(parsed.map((item) => [item.group_id, item.headline]));
};
