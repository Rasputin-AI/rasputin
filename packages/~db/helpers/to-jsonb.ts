import { sql } from 'kysely';
import type { Json } from '../types';

// Strip U+0000 and lone surrogates on values. Editing the JSON text breaks
// source that contains the characters \u0000 (22P02).
export const toJsonbJson = (value: unknown): string =>
	JSON.stringify(value, (_key, item) =>
		typeof item === 'string' ? item.replaceAll('\u0000', '').replace(/[\uD800-\uDFFF]/g, '') : item,
	) ?? 'null';

// node-pg serializes JS arrays as Postgres arrays, not JSON — force jsonb.
export const toJsonb = (value: unknown) => sql<Json>`${toJsonbJson(value)}::jsonb`;
