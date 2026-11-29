import type { ExpressionBuilder } from 'kysely';
import type { TABLES } from '~core/constants';
import type { DB } from '~db';
import { type Environment, environmentSchema } from '~db/schemas/schema-primitives';
import { encodeJsonBase64Url } from '~utils/binary';

export type ExecutionTypeListCursor = {
	lastSeenAt: Date | null;
	executionKey: string;
	environment: Environment;
};

export const encodeExecutionTypeListCursor = (cursor: ExecutionTypeListCursor): string =>
	encodeJsonBase64Url({
		t: cursor.lastSeenAt?.toISOString() ?? null,
		k: cursor.executionKey,
		e: cursor.environment,
	});

export const decodeExecutionTypeListCursor = (cursor: string): ExecutionTypeListCursor | null => {
	try {
		const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
		if (
			typeof parsed !== 'object' ||
			parsed === null ||
			!('t' in parsed) ||
			!('k' in parsed) ||
			!('e' in parsed) ||
			(parsed.t !== null && typeof parsed.t !== 'string') ||
			typeof parsed.k !== 'string'
		) {
			return null;
		}
		const environment = environmentSchema.safeParse(parsed.e);
		if (parsed.k.length === 0 || !environment.success) return null;

		let lastSeenAt: Date | null = null;
		if (typeof parsed.t === 'string') {
			lastSeenAt = new Date(parsed.t);
			if (Number.isNaN(lastSeenAt.getTime())) return null;
		}

		return { lastSeenAt, executionKey: parsed.k, environment: environment.data };
	} catch {
		return null;
	}
};

export const whereExecutionTypeAfterCursor = (
	eb: ExpressionBuilder<DB, typeof TABLES.ExecutionType>,
	cursor: ExecutionTypeListCursor,
) => {
	if (cursor.lastSeenAt === null) {
		return eb.and([
			eb('last_seen_at', 'is', null),
			eb.or([
				eb('execution_key', '<', cursor.executionKey),
				eb.and([
					eb('execution_key', '=', cursor.executionKey),
					eb('environment', '<', cursor.environment),
				]),
			]),
		]);
	}

	const lastSeenAt = cursor.lastSeenAt;
	return eb.or([
		eb('last_seen_at', '<', lastSeenAt),
		eb.and([eb('last_seen_at', '=', lastSeenAt), eb('execution_key', '<', cursor.executionKey)]),
		eb.and([
			eb('last_seen_at', '=', lastSeenAt),
			eb('execution_key', '=', cursor.executionKey),
			eb('environment', '<', cursor.environment),
		]),
		eb('last_seen_at', 'is', null),
	]);
};
