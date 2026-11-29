import { describe, expect, test } from 'bun:test';
import type { IngestEvent, IngestSummary } from '~core/data-types';
import type { StackFrame } from '~db/schemas';
import { createFingerprint } from '../fingerprint/create-fingerprint';
import { ingestEventFromSummary } from '../ingest-event-from-summary';

const ctx = 'parity';

const frame = (partial: Partial<StackFrame> & Pick<StackFrame, 'filename'>): StackFrame => ({
	in_app: true,
	...partial,
});

const event = (overrides: Partial<IngestEvent> = {}): IngestEvent => ({
	type: 'TypeError',
	message: 'User 12345 not found',
	stack_frames: [
		frame({ filename: '/app/src/users/get-user.ts', function: 'getUser', lineno: 42 }),
		frame({ filename: '/app/src/routes/users.ts', function: 'handler', lineno: 18 }),
		frame({
			filename: '/app/node_modules/elysia/index.js',
			function: 'handle',
			lineno: 900,
			in_app: false,
		}),
	],
	occurred_at: '2026-07-28T18:00:00.000Z',
	environment: 'production',
	origin: 'server',
	resolution: 'exact',
	release: 'abc123',
	...overrides,
});

const summaryFromEvent = (identity: IngestEvent, count = 100): IngestSummary => ({
	count,
	window_start: '2026-07-29T12:00:00.000Z',
	window_end: '2026-07-29T12:01:00.000Z',
	type: identity.type,
	message: identity.message,
	stack_frames: identity.stack_frames,
	environment: identity.environment,
	origin: identity.origin,
	release: identity.release,
	resolution: identity.resolution,
	...(identity.code !== undefined ? { code: identity.code } : {}),
});

const cases: {
	label: string;
	identity: IngestEvent;
	expectedTier: 'in_app' | 'vendor' | 'message';
}[] = [
	{
		label: 'in_app tier',
		identity: event(),
		expectedTier: 'in_app',
	},
	{
		label: 'vendor tier',
		identity: event({
			type: 'Error',
			message: 'lib blew up',
			stack_frames: [
				frame({
					filename: 'node_modules/some-lib/index.js',
					function: 'blowUp',
					lineno: 10,
					in_app: false,
				}),
			],
		}),
		expectedTier: 'vendor',
	},
	{
		label: 'message tier',
		identity: event({
			type: 'Error',
			message: 'boom for user 111',
			stack_frames: [],
		}),
		expectedTier: 'message',
	},
];

describe('ingestEventFromSummary', () => {
	test.each(cases)('$label — summary fingerprints match exemplar', ({ identity, expectedTier }) => {
		const exemplar = createFingerprint(identity, ctx);
		const summary = summaryFromEvent(identity);
		const fromSummary = createFingerprint(ingestEventFromSummary(summary), ctx);

		expect(fromSummary.fingerprint).toBe(exemplar.fingerprint);
		expect(fromSummary.tier).toBe(expectedTier);
		expect(exemplar.tier).toBe(expectedTier);
	});
});
