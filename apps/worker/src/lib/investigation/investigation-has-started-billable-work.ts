import { TABLES } from '~core/constants';
import { db } from '~db';

export const investigationHasStartedBillableWork = async (
	investigationId: string,
): Promise<boolean> => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.leftJoin(TABLES.Conversation, 'conversations.id', 'investigations.conversation_id')
		.select('boxd_machine_id')
		.where('investigations.id', '=', investigationId)
		.executeTakeFirst();

	return Boolean(row?.boxd_machine_id);
};
