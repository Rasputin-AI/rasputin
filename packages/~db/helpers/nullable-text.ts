import { type RawBuilder, sql } from 'kysely';

/** Postgres needs an explicit text cast when binding nullable values in raw SQL. */
export const nullableText = (value: string | null): RawBuilder<string | null> => {
	return value === null ? sql`NULL::text` : sql`${value}::text`;
};
