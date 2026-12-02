import { afterAll, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { DB } from '../types';

// Use a disposable PostgreSQL database. Each run creates and drops its own schema.
const url = process.env.RESOLUTION_TEST_DATABASE_URL;
const schema = `resolution_test_${crypto.randomUUID().replaceAll('-', '')}`;
const repoRoot = resolve(import.meta.dir, '../../..');
let pool: pg.Pool;
let database: Kysely<DB>;
let resolveGroup: typeof import('../services/error-groups-service/lib/resolve-error-group-from-deploy').resolveErrorGroupFromDeploy;
let manualResolveGroup: typeof import('../services/error-groups-service/lib/manual-resolve-error-group').manualResolveErrorGroup;
let resolveSilentGroup: typeof import('../services/error-groups-service/lib/resolve-silent-error-group').resolveSilentErrorGroup;
let sweepSilentGroups: typeof import('../../../apps/worker/src/lib/resolution/auto-resolve-silent-error-groups').autoResolveSilentErrorGroups;
let markAsNoise: typeof import('../services/error-groups-service/lib/mark-error-group-as-noise').markErrorGroupAsNoise;
let evaluateDeploy: typeof import('../../../apps/worker/src/lib/resolution/evaluate-fix-containment').evaluateContainmentForDeploy;
const compareCommits = mock(async () => ({
	status: 'ahead',
	commits: [{ sha: 'new', message: 'Rasputin-Fix: inv' }],
}));
const getGithubContext = mock(async () => ({ installationId: 1, repoFullName: 'owner/repo' }));
let createBuffer: typeof import('../../../apps/api/src/routes/ingest/lib/error-grouping/bump-counts/batch-error-group-id-buffer').createBatchErrorGroupIdBuffer;

const oldAt = new Date('2026-10-01T12:00:00Z');
const deployAt = new Date('2026-10-03T12:00:00Z');
const laterAt = new Date('2026-10-04T12:00:00Z');
const silenceNow = new Date('2026-10-10T12:00:00Z');
const silenceCutoff = new Date('2026-10-03T12:00:00Z');

describe.skipIf(!url)('deployment resolution with real ingestion counters', () => {
	beforeAll(async () => {
		pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
		await pool.query(`CREATE SCHEMA ${schema}`);
		await pool.query(`
			CREATE TYPE resolved_via AS ENUM ('ancestry', 'marker', 'pr_ref', 'silence', 'stale', 'manual');
			CREATE TYPE error_group_event_type AS ENUM ('triaged', 'resolved', 'reopened', 'fix_deployed');
			CREATE TYPE fix_state AS ENUM ('none', 'proposed', 'merged', 'deployed');
			CREATE TABLE deploys (id text PRIMARY KEY, project_id text, first_seen_at timestamptz NOT NULL,
				organization_id text DEFAULT 'org', release text DEFAULT 'sha', environment text DEFAULT 'production');
			CREATE TABLE error_groups (
				id text PRIMARY KEY, organization_id text, project_id text, classification text,
				triaged_at timestamptz,
				resolution_state text NOT NULL DEFAULT 'open', resolved_via text,
				resolved_by_investigation_id text, resolved_in_deploy_id text, resolved_at timestamptz,
				regression_armed_at timestamptz, regressed_at timestamptz, regressed_in_deploy_id text,
				pending_resolution_type text, pending_resolution_commit_sha text,
				pending_resolution_requested_at timestamptz,
				occurrence_count bigint NOT NULL DEFAULT 0, last_seen_at timestamptz NOT NULL,
				first_seen_at timestamptz NOT NULL, first_deploy_id text NOT NULL, updated_at timestamptz,
				daily_counts jsonb NOT NULL DEFAULT '{}',
				environment_stats jsonb NOT NULL DEFAULT '{}',
				counts_by_release jsonb NOT NULL DEFAULT '{}'
			);
			CREATE TABLE error_group_events (
				id text DEFAULT gen_random_uuid()::text, organization_id text, error_group_id text,
				investigation_id text, type error_group_event_type, payload jsonb, created_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
			);
			CREATE TABLE investigations (
				id text PRIMARY KEY, organization_id text DEFAULT 'org', project_id text DEFAULT 'project', error_group_id text, status text, fix_pr_number integer, fix_state fix_state NOT NULL DEFAULT 'none',
				fix_pr_merge_sha text, last_containment_checked_deploy_id text REFERENCES deploys(id) ON DELETE SET NULL,
				fix_resolved_in_deploy_id text, fix_resolved_at timestamptz, fix_resolved_via resolved_via
			);
		`);
		const migration = await readFile(
			resolve(repoRoot, 'db/migrations/20261003190000_error_group_latest_seen_deploy.sql'),
			'utf8',
		);
		// Apply the actual migration to the isolated schema rather than public.
		await pool.query(
			migration.split('-- migrate:down')[0]!.replaceAll('public.error_groups', 'error_groups'),
		);
		const mergeMigration = await readFile(
			resolve(repoRoot, 'db/migrations/20261003200000_remove_investigation_merge_tracking.sql'),
			'utf8',
		);
		await pool.query(
			mergeMigration.split('-- migrate:down')[0]!.replaceAll('public.', `${schema}.`),
		);
		await pool.query(
			(
				await readFile(
					resolve(
						repoRoot,
						'db/migrations/20261003210000_move_fix_tracking_to_error_group_history.sql',
					),
					'utf8',
				)
			)
				.split('-- migrate:down')[0]!
				.replaceAll('public.', `${schema}.`),
		);
		database = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
		mock.module(resolve(repoRoot, 'packages/~db/client.ts'), () => ({ db: database, pool }));
		mock.module('~core/logger', () => ({
			logger: { info() {}, warning() {}, debug() {}, error() {} },
		}));
		const { ErrorGroupEvents } = await import('../services/error-group-events-service');
		mock.module('~db/services', () => ({
			ErrorGroupEvents,
			ErrorGroups: {
				resolveFromDeploy: (...args: Parameters<typeof resolveGroup>) => resolveGroup(...args),
				resolveSilent: (...args: Parameters<typeof resolveSilentGroup>) =>
					resolveSilentGroup(...args),
			},
			ProjectIntegrations: { getGithubWriteContext: getGithubContext },
		}));
		mock.module('~integrations/server', () => ({
			Github: { forInstallation: () => ({ compareCommits }) },
			OpenCodeClient: { cleanupResolvedWorkspaces: mock(async () => {}) },
		}));
		({ resolveErrorGroupFromDeploy: resolveGroup } = await import(
			'../services/error-groups-service/lib/resolve-error-group-from-deploy'
		));
		({ manualResolveErrorGroup: manualResolveGroup } = await import(
			'../services/error-groups-service/lib/manual-resolve-error-group'
		));
		const { ErrorGroups } = await import('../services/error-groups-service/error-groups-service');
		resolveSilentGroup = (...args) => ErrorGroups.resolveSilent(...args);
		markAsNoise = (...args) => ErrorGroups.markAsNoise(...args);
		({ autoResolveSilentErrorGroups: sweepSilentGroups } = await import(
			'../../../apps/worker/src/lib/resolution/auto-resolve-silent-error-groups'
		));
		({ evaluateContainmentForDeploy: evaluateDeploy } = await import(
			'../../../apps/worker/src/lib/resolution/evaluate-fix-containment'
		));
		({ createBatchErrorGroupIdBuffer: createBuffer } = await import(
			'../../../apps/api/src/routes/ingest/lib/error-grouping/bump-counts/batch-error-group-id-buffer'
		));
	});

	beforeEach(async () => {
		compareCommits.mockClear();
		getGithubContext.mockClear();
		await pool.query('TRUNCATE error_groups, error_group_events, investigations, deploys');
		await pool.query(
			'INSERT INTO deploys (id, project_id, first_seen_at) VALUES ($1, $2, $3), ($4, $2, $5), ($6, $2, $7)',
			['old', 'project', oldAt, 'new', deployAt, 'later', laterAt],
		);
		await pool.query(
			`
			INSERT INTO error_groups (id, organization_id, project_id, classification,
				first_seen_at, last_seen_at, first_deploy_id, pending_resolution_type, pending_resolution_requested_at, triaged_at)
			VALUES ('group', 'org', 'project', 'valid', $1, $1, 'old', 'next_deploy', $2, $1)
		`,
			[oldAt, new Date('2026-10-02T12:00:00Z')],
		);
	});

	afterAll(async () => {
		if (!pool) return;
		await pool.query(`DROP SCHEMA ${schema} CASCADE`);
		await database.destroy();
	});

	const ingest = async (deployId: string, occurredAt = deployAt, delta = 1) => {
		const buffer = createBuffer();
		return database.transaction().execute(async (trx) => {
			await buffer.bump(trx, {
				organizationId: 'org',
				projectId: 'project',
				errorGroupId: 'group',
				release: deployId,
				environment: 'production',
				deployId,
				occurredAt,
				delta,
			});
			return buffer.flush(trx);
		});
	};
	const group = async () => (await pool.query('SELECT * FROM error_groups')).rows[0];
	const resolvePending = () => resolveGroup('group', 'new', 'ancestry', 'test', deployAt);
	const resolveSilent = () => resolveSilentGroup('group', 'test', silenceCutoff, silenceNow);

	test.each([
		'next_deploy',
		'commit',
	] as const)('marking as noise clears a pending %s request and preserves occurrences', async (type) => {
		await pool.query(
			'UPDATE error_groups SET pending_resolution_type = $1, pending_resolution_commit_sha = $2',
			[type, type === 'commit' ? 'a'.repeat(40) : null],
		);
		expect(await markAsNoise('group', 'org', 'test', deployAt)).toEqual({ status: 'marked' });
		expect(await group()).toMatchObject({
			classification: 'noise',
			triaged_at: oldAt,
			pending_resolution_type: null,
			pending_resolution_commit_sha: null,
			pending_resolution_requested_at: null,
		});
		await ingest('new');
		expect(await group()).toMatchObject({ classification: 'noise', occurrence_count: '1' });
		expect(await resolvePending()).toEqual({ status: 'not_found' });
	});

	test('marking as noise cannot change another organization or a missing group', async () => {
		expect(await markAsNoise('group', 'another-org', 'test')).toEqual({ status: 'not_found' });
		expect(await markAsNoise('missing', 'org', 'test')).toEqual({ status: 'not_found' });
		expect(await group()).toMatchObject({
			classification: 'valid',
			pending_resolution_type: 'next_deploy',
		});
	});

	test.each([
		'next_deploy',
		'commit',
	] as const)('inactivity resolution clears a pending %s request before a later regression', async (type) => {
		await pool.query(
			'UPDATE error_groups SET pending_resolution_type = $1, pending_resolution_commit_sha = $2',
			[type, type === 'commit' ? 'a'.repeat(40) : null],
		);
		await ingest('old', oldAt, 5);
		expect(await resolveSilent()).toEqual({ status: 'resolved' });
		const resolved = await group();
		expect(resolved).toMatchObject({
			resolution_state: 'resolved',
			resolved_via: 'silence',
			resolved_at: silenceNow,
			regression_armed_at: silenceNow,
			pending_resolution_type: null,
			pending_resolution_commit_sha: null,
			pending_resolution_requested_at: null,
		});
		expect((await pool.query('SELECT payload FROM error_group_events')).rows[0].payload).toEqual({
			via: 'silence',
			deploy_id: null,
			occurrence_count: 5,
		});
		expect(await ingest('new', new Date(silenceNow.getTime() + 1_000))).toEqual(['group']);
		expect(await group()).toMatchObject({
			resolution_state: 'open',
			pending_resolution_type: null,
			pending_resolution_commit_sha: null,
			pending_resolution_requested_at: null,
		});
	});

	test.each([
		silenceCutoff,
		silenceNow,
	])('does not resolve a sweep candidate that received an occurrence at %s', async (occurredAt) => {
		// The sweep selected this id while it was inactive; ingestion ran before resolution.
		await ingest('new', occurredAt);
		expect(await resolveSilent()).toEqual({ status: 'not_silent' });
		expect(await group()).toMatchObject({
			resolution_state: 'open',
			last_seen_at: occurredAt,
			pending_resolution_type: 'next_deploy',
		});
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(0);
	});

	test('an occurrence racing with inactivity resolution leaves the group open', async () => {
		const occurredAt = new Date(silenceNow.getTime() + 1_000);
		await Promise.all([resolveSilent(), ingest('new', occurredAt)]);
		expect(await group()).toMatchObject({
			resolution_state: 'open',
			last_seen_at: occurredAt,
			occurrence_count: '1',
		});
	});

	test('concurrent inactivity jobs resolve once and record one history event', async () => {
		const results = await Promise.all([resolveSilent(), resolveSilent()]);
		expect(results.map((result) => result.status).sort()).toEqual(['already_resolved', 'resolved']);
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(1);
	});

	test.each([
		'pending',
		'running',
	])('inactivity resolution preserves a group with a %s investigation', async (status) => {
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, status) VALUES ('inv', 'group', $1)",
			[status],
		);
		expect(await resolveSilent()).toEqual({ status: 'investigating' });
		expect((await group()).pending_resolution_type).toBe('next_deploy');
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(0);
	});

	test('the daily sweep passes its seven-day cutoff and counts only completed resolutions', async () => {
		expect(await sweepSilentGroups('test', silenceNow)).toBe(1);
		expect((await group()).pending_resolution_type).toBeNull();
		expect(await sweepSilentGroups('test', silenceNow)).toBe(0);
	});

	test.each([
		'next_deploy',
		'commit',
	] as const)('manual resolution cancels a pending %s request even after the issue regresses', async (type) => {
		await pool.query(
			'UPDATE error_groups SET pending_resolution_type = $1, pending_resolution_commit_sha = $2',
			[type, type === 'commit' ? 'a'.repeat(40) : null],
		);
		expect(await manualResolveGroup('group', 'test', deployAt)).toEqual({ status: 'resolved' });
		const resolved = await group();
		expect(resolved.resolution_state).toBe('resolved');
		expect(resolved.resolved_via).toBe('manual');
		expect(resolved.pending_resolution_type).toBeNull();
		expect(resolved.pending_resolution_commit_sha).toBeNull();
		expect(resolved.pending_resolution_requested_at).toBeNull();

		expect(await ingest('new', new Date(deployAt.getTime() + 1_000))).toEqual(['group']);
		const reopened = await group();
		expect(reopened.resolution_state).toBe('open');
		expect(reopened.pending_resolution_type).toBeNull();
		expect(reopened.pending_resolution_commit_sha).toBeNull();
		expect(reopened.pending_resolution_requested_at).toBeNull();
		expect(
			(await pool.query('SELECT type FROM error_group_events')).rows.map((row) => row.type),
		).toEqual(['resolved', 'reopened']);
	});

	test('a blocked manual resolution preserves the pending request', async () => {
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, status) VALUES ('inv', 'group', 'running')",
		);
		expect(await manualResolveGroup('group', 'test', deployAt)).toEqual({
			status: 'investigating',
		});
		const unchanged = await group();
		expect(unchanged.resolution_state).toBe('open');
		expect(unchanged.pending_resolution_type).toBe('next_deploy');
		expect(unchanged.pending_resolution_requested_at).not.toBeNull();
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(0);
	});

	test('keeps the group open when the error is what reveals the new deployment', async () => {
		await ingest('new');
		expect(await resolvePending()).toEqual({ status: 'still_occurring' });
		expect((await group()).resolution_state).toBe('open');
		expect((await group()).pending_resolution_type).toBeNull();
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(0);
	});

	test('counts SDK summaries even though no occurrence sample was saved', async () => {
		await ingest('new', deployAt, 100);
		expect((await group()).occurrence_count).toBe('100');
		expect(await resolvePending()).toEqual({ status: 'still_occurring' });
	});

	test('keeps the group open if a newer deployment already has errors', async () => {
		await ingest('later', laterAt);
		expect(await resolvePending()).toEqual({ status: 'still_occurring' });
	});

	test('old-release traffic after deployment does not prevent resolution', async () => {
		await ingest('old', laterAt);
		expect(await resolvePending()).toEqual({ status: 'resolved' });
		expect((await group()).resolved_in_deploy_id).toBe('new');
	});

	test('late old-release traffic cannot erase evidence from the new deployment', async () => {
		await ingest('new');
		await ingest('old', laterAt);
		expect((await group()).latest_seen_deploy_at).toEqual(deployAt);
		expect(await resolvePending()).toEqual({ status: 'still_occurring' });
	});

	test('tracks every deployment in a mixed batch, not just the latest event timestamp', async () => {
		const buffer = createBuffer();
		await database.transaction().execute(async (trx) => {
			for (const [deployId, occurredAt] of [
				['new', deployAt],
				['old', laterAt],
			] as const) {
				await buffer.bump(trx, {
					organizationId: 'org',
					projectId: 'project',
					errorGroupId: 'group',
					release: deployId,
					environment: 'production',
					deployId,
					occurredAt,
				});
			}
			await buffer.flush(trx);
		});
		expect(await resolvePending()).toEqual({ status: 'still_occurring' });
	});

	test('reopens normally when an occurrence arrives after successful resolution', async () => {
		await ingest('old', oldAt);
		expect(await resolvePending()).toEqual({ status: 'resolved' });
		expect(await ingest('new')).toEqual(['group']);
		expect((await group()).resolution_state).toBe('open');
		expect(
			(await pool.query('SELECT type FROM error_group_events')).rows.map((row) => row.type),
		).toEqual(['resolved', 'reopened']);
	});

	test('leaves repeated successful resolution jobs idempotent', async () => {
		await ingest('old', oldAt);
		expect(await resolvePending()).toEqual({ status: 'resolved' });
		expect(await resolvePending()).toEqual({ status: 'already_resolved' });
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(1);
	});

	test('does not swallow an occurrence racing with the resolution transaction', async () => {
		await ingest('old', oldAt);
		await Promise.all([resolvePending(), ingest('new')]);
		expect((await group()).resolution_state).toBe('open');
		expect((await group()).latest_seen_deploy_at).toEqual(deployAt);
	});

	test('last_seen_at alone does not block deployment resolution without a deployment marker', async () => {
		await pool.query('UPDATE error_groups SET last_seen_at = $1', [laterAt]);
		expect(await resolvePending()).toEqual({ status: 'resolved' });
		expect((await group()).resolved_in_deploy_id).toBe('new');
	});

	test('history records a shipped fix that fails, without closing the issue on a retry', async () => {
		await ingest('new');
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number) VALUES ('inv', 'group', 42)",
		);
		expect(await resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv')).toEqual({
			status: 'still_occurring',
		});
		expect((await group()).resolution_state).toBe('open');
		const events = (await pool.query('SELECT * FROM error_group_events')).rows;
		expect(events).toHaveLength(1);
		expect(events[0]).toMatchObject({
			type: 'fix_deployed',
			investigation_id: 'inv',
			payload: { via: 'marker', deploy_id: 'new', still_occurring: true },
		});
		expect(await resolveGroup('group', 'later', 'marker', 'test', laterAt, 'inv')).toEqual({
			status: 'already_recorded',
		});
		expect((await group()).resolution_state).toBe('open');
	});

	test('a proposed fix resolves its group when deployed, and repeats are idempotent', async () => {
		await ingest('old', oldAt);
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number) VALUES ('inv', 'group', 42)",
		);
		expect(await resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv')).toEqual({
			status: 'resolved',
		});
		const resolved = await group();
		expect(resolved.resolution_state).toBe('resolved');
		expect(resolved.resolved_via).toBe('marker');
		expect(await resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv')).toEqual({
			status: 'already_recorded',
		});
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(2);
		expect(resolved.resolved_by_investigation_id).toBe('inv');
		expect(
			(await pool.query("SELECT payload FROM error_group_events WHERE type = 'fix_deployed'"))
				.rows[0].payload.still_occurring,
		).toBe(false);
		await ingest('new');
		expect(await resolveGroup('group', 'later', 'marker', 'test', laterAt, 'inv')).toEqual({
			status: 'already_recorded',
		});
		expect((await group()).resolution_state).toBe('open');
	});

	test('a failed PR fix preserves an independent pending commit request', async () => {
		await ingest('new');
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number) VALUES ('inv', 'group', 42)",
		);
		await pool.query(
			"UPDATE error_groups SET pending_resolution_type = 'commit', pending_resolution_commit_sha = 'future-sha'",
		);
		expect(await resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv')).toEqual({
			status: 'still_occurring',
		});
		expect((await group()).pending_resolution_commit_sha).toBe('future-sha');
		expect((await group()).pending_resolution_type).toBe('commit');
	});

	test('concurrent marker jobs record one delivery and one resolution', async () => {
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number) VALUES ('inv', 'group', 42)",
		);
		const results = await Promise.all([
			resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv'),
			resolveGroup('group', 'new', 'marker', 'test', deployAt, 'inv'),
		]);
		expect(results.map((result) => result.status).sort()).toEqual(['already_recorded', 'resolved']);
		expect((await pool.query('SELECT * FROM error_group_events')).rows).toHaveLength(2);
	});

	test('the worker uses PR references and delivery history instead of investigation state', async () => {
		await pool.query('UPDATE error_groups SET pending_resolution_type = NULL');
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number) VALUES ('inv', 'group', 42)",
		);
		await evaluateDeploy('new', 'test');
		expect(compareCommits).toHaveBeenCalledTimes(1);
		expect((await group()).resolution_state).toBe('resolved');
		expect((await group()).resolved_by_investigation_id).toBe('inv');
		await ingest('new');
		compareCommits.mockClear();
		getGithubContext.mockClear();
		await evaluateDeploy('new', 'test');
		expect(getGithubContext).not.toHaveBeenCalled();
		expect(compareCommits).not.toHaveBeenCalled();
		expect((await group()).resolution_state).toBe('open');
	});

	test('the worker leaves investigations without PR references out of marker resolution', async () => {
		await pool.query('UPDATE error_groups SET pending_resolution_type = NULL');
		await pool.query("INSERT INTO investigations (id, error_group_id) VALUES ('inv', 'group')");
		await evaluateDeploy('new', 'test');
		expect(getGithubContext).not.toHaveBeenCalled();
		expect((await group()).resolution_state).toBe('open');
	});

	test('the migration preserves delivery history and can restore the old columns', async () => {
		const migration = (
			await readFile(
				resolve(
					repoRoot,
					'db/migrations/20261003210000_move_fix_tracking_to_error_group_history.sql',
				),
				'utf8',
			)
		)
			.replaceAll('public.', `${schema}.`)
			.split('-- migrate:down');
		await pool.query(migration[1]!);
		await pool.query(
			"INSERT INTO investigations (id, error_group_id, fix_pr_number, fix_state, fix_resolved_via, fix_resolved_in_deploy_id, fix_resolved_at) VALUES ('inv', 'group', 42, 'deployed', 'marker', 'new', $1)",
			[deployAt],
		);
		await pool.query(
			"INSERT INTO error_group_events (organization_id, error_group_id, investigation_id, type, payload) VALUES ('org', 'group', 'inv', 'resolved', $1)",
			[JSON.stringify({ via: 'marker', deploy_id: 'new', occurrence_count: 1 })],
		);
		await pool.query(migration[0]!);
		const events = (
			await pool.query("SELECT * FROM error_group_events WHERE type = 'fix_deployed'")
		).rows;
		expect(events).toHaveLength(1);
		expect(events[0]).toMatchObject({
			investigation_id: 'inv',
			error_group_id: 'group',
			created_at: deployAt,
			payload: { via: 'marker', deploy_id: 'new', still_occurring: null },
		});
		expect(
			(
				await pool.query(
					"SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'investigations' AND column_name IN ('fix_state', 'fix_resolved_via', 'fix_resolved_in_deploy_id', 'fix_resolved_at')",
					[schema],
				)
			).rows,
		).toHaveLength(0);
		expect(
			(await pool.query("SELECT fix_pr_number FROM investigations WHERE id = 'inv'")).rows[0]
				.fix_pr_number,
		).toBe(42);
		await pool.query(migration[1]!);
		expect(
			(
				await pool.query(
					"SELECT fix_state, fix_resolved_at, fix_resolved_via, fix_resolved_in_deploy_id FROM investigations WHERE id = 'inv'",
				)
			).rows[0],
		).toEqual({
			fix_state: 'deployed',
			fix_resolved_at: deployAt,
			fix_resolved_via: 'marker',
			fix_resolved_in_deploy_id: 'new',
		});
		expect((await pool.query('SELECT type FROM error_group_events')).rows).toEqual([
			{ type: 'resolved' },
		]);
		await pool.query(migration[0]!);
	});

	test('merge-tracking migration supports existing states and rollback', async () => {
		const separation = (
			await readFile(
				resolve(
					repoRoot,
					'db/migrations/20261003210000_move_fix_tracking_to_error_group_history.sql',
				),
				'utf8',
			)
		)
			.replaceAll('public.', `${schema}.`)
			.split('-- migrate:down');
		await pool.query(separation[1]!);
		const migration = (
			await readFile(
				resolve(repoRoot, 'db/migrations/20261003200000_remove_investigation_merge_tracking.sql'),
				'utf8',
			)
		).replaceAll('public.', `${schema}.`);
		const [up, down] = migration.split('-- migrate:down');
		await pool.query(down!);
		await pool.query(
			"INSERT INTO investigations (id, fix_state) VALUES ('1', 'none'), ('2', 'proposed'), ('3', 'merged'), ('4', 'deployed')",
		);
		await pool.query(up!);
		expect(
			(await pool.query('SELECT fix_state FROM investigations ORDER BY id')).rows.map(
				(row) => row.fix_state,
			),
		).toEqual(['none', 'proposed', 'proposed', 'deployed']);
		expect(
			(
				await pool.query(
					"SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'investigations' AND column_name IN ('fix_pr_merge_sha', 'last_containment_checked_deploy_id')",
					[schema],
				)
			).rows,
		).toHaveLength(0);
		await pool.query("INSERT INTO investigations (id) VALUES ('default-state')");
		expect(
			(await pool.query("SELECT fix_state FROM investigations WHERE id = 'default-state'")).rows[0]
				.fix_state,
		).toBe('none');
		await pool.query(separation[0]!);
	});
});
