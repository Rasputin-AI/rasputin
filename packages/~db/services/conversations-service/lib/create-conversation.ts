import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { type DB, db } from '../../..';

export const createConversation = async (
	input: {
		organizationId: string;
		projectId?: string | null;
		createdByUserId?: string | null;
		agentKey: string;
		title?: string;
	},
	trx: Transaction<DB> | typeof db = db,
) =>
	trx
		.insertInto(TABLES.Conversation)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId ?? null,
			created_by_user_id: input.createdByUserId ?? null,
			agent_key: input.agentKey,
			title: input.title ?? null,
		})
		.returning('id')
		.executeTakeFirstOrThrow();
