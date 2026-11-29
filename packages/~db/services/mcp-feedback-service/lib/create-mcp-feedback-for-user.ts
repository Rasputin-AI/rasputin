import { MINUTE_MS, TABLES } from '~core/constants';
import { db } from '../../..';
import type { McpFeedbackKind } from '../../../schemas/mcp-feedback-schema';

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 10 * MINUTE_MS;

export const createMcpFeedbackForUser = async (input: {
	userId: string;
	clientId: string;
	kind: McpFeedbackKind;
	tryingToDo: string;
	tool?: string;
	suggestedShape?: string;
	details?: string;
}): Promise<
	{ submitted: true; reason: null; id: string } | { submitted: false; reason: 'rate_limited' }
> => {
	const recent = await db
		.selectFrom(TABLES.McpFeedback)
		.select((eb) => eb.fn.countAll<number>().as('count'))
		.where('user_id', '=', input.userId)
		.where('created_at', '>', new Date(Date.now() - WINDOW_MS))
		.executeTakeFirst();

	if (Number(recent?.count ?? 0) >= MAX_PER_WINDOW) {
		return { submitted: false, reason: 'rate_limited' };
	}

	const row = await db
		.insertInto(TABLES.McpFeedback)
		.values({
			user_id: input.userId,
			client_id: input.clientId,
			kind: input.kind,
			trying_to_do: input.tryingToDo,
			tool: input.tool ?? null,
			suggested_shape: input.suggestedShape ?? null,
			details: input.details ?? null,
		})
		.returning('id')
		.executeTakeFirstOrThrow();

	return { submitted: true, reason: null, id: row.id };
};
