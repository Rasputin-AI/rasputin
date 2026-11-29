import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { toJsonb } from '../../../helpers';
import {
	type ConversationArtifacts,
	type ConversationRevisionSchema,
	conversationRevisionSchema,
} from '../../../schemas';
import { changedRevisionCandidates } from './changed-revision-candidates';

const readLatestConversationRevisions = async (trx: Transaction<DB>, conversationId: string) => {
	const rows = await trx
		.selectFrom(TABLES.ConversationRevision)
		.selectAll()
		.where('conversation_id', '=', conversationId)
		.distinctOn('kind')
		.orderBy('kind')
		.orderBy('position', 'desc')
		.execute();

	const revisions = rows.map((row) => conversationRevisionSchema.parse(row));
	return {
		report: revisions.find((row) => row.kind === 'report') ?? null,
		fix: revisions.find((row) => row.kind === 'fix') ?? null,
		reportChanged: false,
		fixChanged: false,
	};
};

export const saveConversationRevisions = async (
	trx: Transaction<DB>,
	conversationId: string,
	messageId: string,
	artifacts: ConversationArtifacts | null,
) => {
	if (!artifacts) return null;

	const latest = await readLatestConversationRevisions(trx, conversationId);
	const latestRows = [latest.report, latest.fix].filter((row) => row !== null);
	const changes = changedRevisionCandidates(latestRows, artifacts);

	const saved = changes.length
		? await trx
				.insertInto(TABLES.ConversationRevision)
				.values(
					changes.map(({ kind, content }) => ({
						conversation_id: conversationId,
						message_id: messageId,
						kind,
						content: toJsonb(content),
					})),
				)
				.returningAll()
				.execute()
		: [];

	const revisions: ConversationRevisionSchema[] = [
		...saved.map((row) => conversationRevisionSchema.parse(row)),
		...latestRows,
	];

	return {
		report: revisions.find((row) => row.kind === 'report') ?? null,
		fix: revisions.find((row) => row.kind === 'fix') ?? null,
		reportChanged: changes.some((row) => row.kind === 'report'),
		fixChanged: changes.some((row) => row.kind === 'fix'),
	};
};
