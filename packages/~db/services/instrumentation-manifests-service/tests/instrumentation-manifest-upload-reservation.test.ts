import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { INSTRUMENTATION_MANIFEST_UPLOAD_RESERVATION_MS } from '~core/constants';
import {
	reservationIsAcquirable,
	reservationTokenIsValid,
	reservationTokenOwnsPending,
} from '../lib/reservation-is-acquirable';

const sha256Hex = (value: string) => createHash('sha256').update(value).digest('hex');

type Receipt = {
	status: 'pending' | 'stored';
	reservedUntil: Date | null;
	tokenHash: string | null;
	manifestId: string | null;
	verification: { status: 'unavailable' | 'verified'; verified: number; unresolved: [] };
};

type Outcome =
	| { outcome: 'upload'; token: string }
	| { outcome: 'stored'; verification: Receipt['verification'] }
	| { outcome: 'in_progress' };

const keyOf = (projectId: string, release: string, fingerprint: string) =>
	`${projectId}\0${release}\0${fingerprint}`;

const createReceipts = () => {
	const rows = new Map<string, Receipt>();

	const acquire = (
		projectId: string,
		release: string,
		fingerprint: string,
		token: string,
		now: Date,
	): Outcome => {
		const key = keyOf(projectId, release, fingerprint);
		const row = rows.get(key);
		if (!row || reservationIsAcquirable(row, now)) {
			rows.set(key, {
				status: 'pending',
				reservedUntil: new Date(now.getTime() + INSTRUMENTATION_MANIFEST_UPLOAD_RESERVATION_MS),
				tokenHash: sha256Hex(token),
				manifestId: null,
				verification: { status: 'unavailable', verified: 0, unresolved: [] },
			});
			return { outcome: 'upload', token };
		}
		if (row.status === 'stored' && row.manifestId) {
			return { outcome: 'stored', verification: row.verification };
		}
		return { outcome: 'in_progress' };
	};

	const complete = (
		projectId: string,
		release: string,
		fingerprint: string,
		manifestId: string,
		verification: Receipt['verification'],
		token: string,
	) => {
		const key = keyOf(projectId, release, fingerprint);
		const row = rows.get(key);
		if (!row || !reservationTokenOwnsPending(row, sha256Hex(token))) {
			return false;
		}

		rows.set(key, {
			status: 'stored',
			reservedUntil: null,
			tokenHash: null,
			manifestId,
			verification,
		});
		return true;
	};

	const prune = (manifestId: string) => {
		for (const [key, row] of rows) {
			if (row.manifestId === manifestId) rows.delete(key);
		}
	};

	const pruneExpired = (at: Date) => {
		for (const [key, row] of rows) {
			if (
				row.status === 'pending' &&
				row.reservedUntil !== null &&
				row.reservedUntil.getTime() < at.getTime()
			) {
				rows.delete(key);
			}
		}
	};

	return { rows, acquire, complete, prune, pruneExpired };
};

const now = new Date('2026-11-15T10:00:00.000Z');
const later = new Date(now.getTime() + INSTRUMENTATION_MANIFEST_UPLOAD_RESERVATION_MS + 1_000);
const verification = { status: 'unavailable' as const, verified: 0, unresolved: [] as [] };

describe('instrumentation manifest upload reservation', () => {
	test('first caller uploads and a later identical caller skips', () => {
		const receipts = createReceipts();
		expect(receipts.acquire('p1', 'abc', 'fp1', 't1', now)).toEqual({
			outcome: 'upload',
			token: 't1',
		});
		expect(receipts.complete('p1', 'abc', 'fp1', 'm1', verification, 't1')).toBe(true);
		expect(receipts.acquire('p1', 'abc', 'fp1', 't2', now)).toEqual({
			outcome: 'stored',
			verification,
		});
	});

	test('thirty simultaneous callers produce one reservation', () => {
		const receipts = createReceipts();
		const results = Array.from({ length: 30 }, (_, index) =>
			receipts.acquire('p1', 'abc', 'fp1', `t${index}`, now),
		);
		expect(results.filter((result) => result.outcome === 'upload')).toHaveLength(1);
		expect(results.filter((result) => result.outcome === 'in_progress')).toHaveLength(29);
	});

	test('an expired reservation can be stolen after a failed upload', () => {
		const receipts = createReceipts();
		expect(receipts.acquire('p1', 'abc', 'fp1', 't1', now).outcome).toBe('upload');
		expect(receipts.acquire('p1', 'abc', 'fp1', 't2', now).outcome).toBe('in_progress');
		expect(
			reservationTokenIsValid(receipts.rows.get(keyOf('p1', 'abc', 'fp1'))!, sha256Hex('t1'), now),
		).toBe(true);
		expect(
			reservationTokenIsValid(
				receipts.rows.get(keyOf('p1', 'abc', 'fp1'))!,
				sha256Hex('t1'),
				later,
			),
		).toBe(false);
		expect(receipts.acquire('p1', 'abc', 'fp1', 't3', later)).toEqual({
			outcome: 'upload',
			token: 't3',
		});
		expect(
			reservationTokenIsValid(
				receipts.rows.get(keyOf('p1', 'abc', 'fp1'))!,
				sha256Hex('t1'),
				later,
			),
		).toBe(false);
	});

	test('a stale uploader cannot complete after another machine takes over', () => {
		const receipts = createReceipts();
		expect(receipts.acquire('p1', 'abc', 'fp1', 't1', now).outcome).toBe('upload');
		expect(receipts.acquire('p1', 'abc', 'fp1', 't3', later)).toEqual({
			outcome: 'upload',
			token: 't3',
		});
		expect(receipts.complete('p1', 'abc', 'fp1', 'm-stale', verification, 't1')).toBe(false);
		expect(receipts.rows.get(keyOf('p1', 'abc', 'fp1'))?.status).toBe('pending');
		expect(receipts.complete('p1', 'abc', 'fp1', 'm3', verification, 't3')).toBe(true);
		expect(receipts.rows.get(keyOf('p1', 'abc', 'fp1'))?.manifestId).toBe('m3');
	});

	test('isolates projects, releases, and fingerprints, including sourceRoots changes', () => {
		const receipts = createReceipts();
		expect(receipts.acquire('p1', 'abc', 'fp1', 't1', now).outcome).toBe('upload');
		expect(receipts.acquire('p2', 'abc', 'fp1', 't2', now).outcome).toBe('upload');
		expect(receipts.acquire('p1', 'def', 'fp1', 't3', now).outcome).toBe('upload');
		expect(receipts.acquire('p1', 'abc', 'fp-source-roots', 't4', now).outcome).toBe('upload');
	});

	test('expired pending reservations are deleted while stored receipts remain', () => {
		const receipts = createReceipts();
		receipts.acquire('p1', 'abc', 'fp-pending', 't1', now);
		receipts.acquire('p1', 'abc', 'fp-stored', 't2', now);
		expect(receipts.complete('p1', 'abc', 'fp-stored', 'm1', verification, 't2')).toBe(true);
		receipts.pruneExpired(later);
		expect(receipts.rows.has(keyOf('p1', 'abc', 'fp-pending'))).toBe(false);
		expect(receipts.rows.get(keyOf('p1', 'abc', 'fp-stored'))?.status).toBe('stored');
	});

	test('pruning a stored manifest requires a re-upload', () => {
		const receipts = createReceipts();
		receipts.acquire('p1', 'abc', 'fp1', 't1', now);
		expect(receipts.complete('p1', 'abc', 'fp1', 'm1', verification, 't1')).toBe(true);
		receipts.prune('m1');
		expect(receipts.acquire('p1', 'abc', 'fp1', 't2', now)).toEqual({
			outcome: 'upload',
			token: 't2',
		});
	});
});
