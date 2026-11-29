import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { type DB, db } from '~db';
import { Organizations } from '~db/services';
import env from '~env';
import { closeRedisClients } from '~integrations/server';
import { auth } from '../apps/api/src/auth';

const readEnv = (name: string): string | undefined => process.env[name]?.trim() || undefined;

const readRequired = (name: string): string => {
	const value = readEnv(name);
	if (!value) {
		throw new Error(`${name} is required`);
	}
	return value;
};

const emailLooksValid = (email: string): boolean => email.includes('@') && !email.includes(' ');

const uniqueSlug = async (trx: Transaction<DB>, name: string): Promise<string> => {
	const base = name.toLowerCase().replace(/ /g, '-').trim() || 'org';

	for (let attempt = 0; attempt < 8; attempt++) {
		const slug = attempt === 0 ? base : `${base}-${crypto.randomUUID().slice(0, 4)}`;
		const existing = await trx
			.selectFrom(TABLES.Organization)
			.select('id')
			.where('slug', '=', slug)
			.executeTakeFirst();
		if (!existing) return slug;
	}

	throw new Error('Failed to allocate an organization slug');
};

const provision = async (): Promise<void> => {
	if (env.deploymentMode !== 'self-hosted') {
		throw new Error('This command is only available when DEPLOYMENT_MODE=self-hosted');
	}

	const email = readRequired('RASPUTIN_OWNER_EMAIL').toLowerCase();
	const passwordName = 'RASPUTIN_OWNER_PASSWORD';
	const password = readRequired(passwordName);
	delete process.env[passwordName];

	if (!emailLooksValid(email)) {
		throw new Error('RASPUTIN_OWNER_EMAIL must be a valid email address');
	}

	if (password.length < 8 || password.length > 128) {
		throw new Error('RASPUTIN_OWNER_PASSWORD must be between 8 and 128 characters');
	}

	const name = readEnv('RASPUTIN_OWNER_NAME') || email.split('@')[0] || 'Owner';
	const organizationName = readEnv('RASPUTIN_OWNER_ORGANIZATION') || 'Rasputin';

	const ctx = await auth.$context;
	const passwordHash = await ctx.password.hash(password);
	const now = new Date();
	const userId = crypto.randomUUID();
	const accountId = crypto.randomUUID();
	const organizationId = crypto.randomUUID();
	const memberId = crypto.randomUUID();

	await db.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('provision-self-hosted-owner'))`.execute(trx);

		const existingUser = await trx.selectFrom(TABLES.User).select('id').limit(1).executeTakeFirst();
		if (existingUser) {
			throw new Error('An owner already exists. This command provisions only the first user.');
		}

		const slug = await uniqueSlug(trx, organizationName);

		await trx
			.insertInto(TABLES.User)
			.values({
				id: userId,
				name,
				email,
				emailVerified: true,
				image: null,
				lastActiveOrganizationId: organizationId,
				createdAt: now,
				updatedAt: now,
			})
			.execute();

		await trx
			.insertInto(TABLES.Account)
			.values({
				id: accountId,
				accountId: userId,
				providerId: 'credential',
				userId,
				password: passwordHash,
				accessToken: null,
				refreshToken: null,
				idToken: null,
				accessTokenExpiresAt: null,
				refreshTokenExpiresAt: null,
				scope: null,
				createdAt: now,
				updatedAt: now,
			})
			.execute();

		await trx
			.insertInto(TABLES.Organization)
			.values({
				id: organizationId,
				name: organizationName,
				slug,
				logo: null,
				metadata: null,
				createdAt: now,
				stripeCustomerId: null,
				onboarding_completed_at: null,
			})
			.execute();

		await trx
			.insertInto(TABLES.Member)
			.values({
				id: memberId,
				organizationId,
				userId,
				role: 'owner',
				createdAt: now,
			})
			.execute();

		await Organizations.insertBillingRows(organizationId, trx);
	});

	logger.info('Provisioned self-hosted owner', undefined, {
		email,
		organizationId,
		organizationName,
	});
};

try {
	await provision();
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	process.exitCode = 1;
} finally {
	closeRedisClients();
	await db.destroy();
}
