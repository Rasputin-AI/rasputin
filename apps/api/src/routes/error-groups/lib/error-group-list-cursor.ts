import { type Environment, environmentSchema } from '~db/schemas/schema-primitives';
import { encodeJsonBase64Url } from '~utils/binary';

export type ErrorGroupListCursor = {
	createdAt: Date;
	id: string;
	environment: Environment;
};

export const encodeErrorGroupListCursor = (cursor: ErrorGroupListCursor): string =>
	encodeJsonBase64Url({
		t: cursor.createdAt.toISOString(),
		i: cursor.id,
		e: cursor.environment,
	});

export const decodeErrorGroupListCursor = (cursor: string): ErrorGroupListCursor | null => {
	try {
		const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
		if (
			typeof parsed !== 'object' ||
			parsed === null ||
			!('t' in parsed) ||
			!('i' in parsed) ||
			!('e' in parsed) ||
			typeof parsed.t !== 'string' ||
			typeof parsed.i !== 'string'
		) {
			return null;
		}

		const environment = environmentSchema.safeParse(parsed.e);
		if (parsed.i.length === 0 || !environment.success) return null;

		const createdAt = new Date(parsed.t);
		if (Number.isNaN(createdAt.getTime())) return null;

		return { createdAt, id: parsed.i, environment: environment.data };
	} catch {
		return null;
	}
};
