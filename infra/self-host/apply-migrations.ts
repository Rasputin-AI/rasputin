import { SQL } from 'bun';

const ROOT = '/container';
const API_ROOT = `${ROOT}/apps/api`;

const DBMATE_VERSION = '2.35.1';
const DBMATE_SHA256 = '5f1371fdf2d2798f089832ca73ac42d02694f8e07ed11523ca25a79a1fa9364c';

// dbmate ships per-arch binaries; this install is Linux x86-64.
const DBMATE_URL = `https://github.com/amacneil/dbmate/releases/download/v${DBMATE_VERSION}/dbmate-linux-amd64`;

const OAUTH_CLIENT_RESOURCE_UNIQUE_INDEX = 'oauthClientResource_clientId_resourceId_uidx';

const OAUTH_TABLES = [
	'jwks',
	'oauthClient',
	'oauthResource',
	'oauthClientResource',
	'oauthRefreshToken',
	'oauthAccessToken',
	'oauthConsent',
	'oauthClientAssertion',
] as const;

const OAUTH_INDEXES = [
	'oauthClient_userId_idx',
	'oauthClientResource_clientId_idx',
	'oauthClientResource_resourceId_idx',
	OAUTH_CLIENT_RESOURCE_UNIQUE_INDEX,
	'oauthRefreshToken_clientId_idx',
	'oauthRefreshToken_sessionId_idx',
	'oauthRefreshToken_userId_idx',
	'oauthRefreshToken_authorizationCodeId_idx',
	'oauthAccessToken_clientId_idx',
	'oauthAccessToken_sessionId_idx',
	'oauthAccessToken_userId_idx',
	'oauthAccessToken_authorizationCodeId_idx',
	'oauthAccessToken_refreshId_idx',
	'oauthConsent_clientId_idx',
	'oauthConsent_userId_idx',
] as const;

const run = async (cmd: string[], cwd: string): Promise<void> => {
	const proc = Bun.spawn(cmd, { cwd, stdout: 'inherit', stderr: 'inherit', env: process.env });
	const code = await proc.exited;
	if (code !== 0) process.exit(code);
};

const installDbmate = async (): Promise<string> => {
	const response = await fetch(DBMATE_URL);
	if (!response.ok) {
		throw new Error(`Failed to download dbmate: ${response.status}`);
	}

	const bytes = new Uint8Array(await response.arrayBuffer());
	const digest = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
	if (digest !== DBMATE_SHA256) {
		throw new Error(`dbmate checksum mismatch: ${digest}`);
	}

	const path = '/tmp/dbmate';
	await Bun.write(path, bytes);
	await run(['chmod', '+x', path], ROOT);
	return path;
};

const stampIfApplied = async (sql: SQL, version: string, alreadyApplied: boolean) => {
	if (!alreadyApplied) return;

	await sql`
		INSERT INTO schema_migrations (version)
		VALUES (${version})
		ON CONFLICT (version) DO NOTHING
	`;
	console.log(`Stamped ${version} (already applied by Better Auth)`);
};

// biome-ignore lint/suspicious/noUndeclaredEnvVars: Compose injects this; the script does not run through Turbo.
const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
	throw new Error('DATABASE_URL is required');
}

const dbmate = await installDbmate();

// App migrations reference Better Auth tables (organization, user).
console.log('Applying Better Auth schema');
await run(
	['bun', 'x', '--bun', 'auth@1.7.23', 'migrate', '--yes', '--config', 'src/auth.ts'],
	API_ROOT,
);

const sql = new SQL(databaseUrl);
try {
	await sql`
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version VARCHAR PRIMARY KEY
		)
	`;

	const lastActive = await sql`
		SELECT 1 AS present
		FROM information_schema.columns
		WHERE table_schema = 'public'
			AND table_name = 'user'
			AND column_name = 'lastActiveOrganizationId'
	`;

	const oauthTables = await sql`
		SELECT table_name
		FROM information_schema.tables
		WHERE table_schema = 'public'
	`;

	const presentOauthTables = new Set(
		oauthTables.map((row: { table_name: string }) => String(row.table_name)),
	);
	const missingOauthTables = OAUTH_TABLES.filter((name) => !presentOauthTables.has(name));

	const oauthIndexes = await sql`
		SELECT i.relname AS name, ix.indisunique AS is_unique
		FROM pg_class t
		JOIN pg_index ix ON t.oid = ix.indrelid
		JOIN pg_class i ON i.oid = ix.indexrelid
		JOIN pg_namespace n ON n.oid = t.relnamespace
		WHERE n.nspname = 'public'
			AND ix.indisvalid
	`;

	const presentOauthIndexes = new Map<string, boolean>();
	for (const row of oauthIndexes) {
		presentOauthIndexes.set(String(row.name), Boolean(row.is_unique));
	}

	const missingOauthIndexes = OAUTH_INDEXES.filter((name) => !presentOauthIndexes.has(name)).map(
		(name) => `index ${name}`,
	);

	if (presentOauthIndexes.get(OAUTH_CLIENT_RESOURCE_UNIQUE_INDEX) === false) {
		missingOauthIndexes.push(`index ${OAUTH_CLIENT_RESOURCE_UNIQUE_INDEX} is not unique`);
	}

	const missingOauth = [
		...missingOauthTables.map((name) => `table ${name}`),
		...missingOauthIndexes,
	];

	const oauthStarted =
		OAUTH_TABLES.some((name) => presentOauthTables.has(name)) ||
		OAUTH_INDEXES.some((name) => presentOauthIndexes.has(name));

	if (oauthStarted && missingOauth.length > 0) {
		throw new Error(
			`Better Auth OAuth schema is incomplete (missing ${missingOauth.join(', ')}); not stamping 20261113185429`,
		);
	}

	await stampIfApplied(sql, '20261011221500', lastActive.length > 0);
	await stampIfApplied(sql, '20261113185429', missingOauth.length === 0);
} finally {
	await sql.close();
}

console.log('Applying app migrations');
await run(
	[
		dbmate,
		'--url',
		databaseUrl,
		'--migrations-dir',
		`${ROOT}/db/migrations`,
		'--no-dump-schema',
		'up',
	],
	ROOT,
);
