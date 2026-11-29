import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import env from '~env';
import type { DB } from './types';

// pg returns NUMERIC as strings by default to preserve arbitrary precision.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

/**
 * Built-in arrays like text[] have parsers in pg-types (OID 1009). Custom enum[]
 * types get their own OID per database and fall back to the raw Postgres literal.
 */
async function registerPublicCustomArrayTypeParsers(pool: pg.Pool): Promise<void> {
	const textArrayParser = pg.types.getTypeParser(1009 as number);
	const client = await pool.connect();

	try {
		const result = await client.query<{ oid: number }>(
			`SELECT t.oid
			 FROM pg_type AS t
			 INNER JOIN pg_namespace AS n ON n.oid = t.typnamespace
			 WHERE n.nspname = 'public'
			   AND t.typname ~ '^_'
			   AND t.typelem <> 0`,
		);

		for (const { oid } of result.rows) {
			pg.types.setTypeParser(oid, textArrayParser);
		}
	} finally {
		client.release();
	}
}

const url = env.database.POOLED_URL;
if (!url) throw new Error('DATABASE_URL_POOLED is not set');

export const pool = new pg.Pool({ connectionString: url });
if (!process.env.MOCK_ENV) {
	await registerPublicCustomArrayTypeParsers(pool);
}

export const db = new Kysely<DB>({
	dialect: new PostgresDialect({ pool }),
});
