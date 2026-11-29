import { describe, expect, test } from 'bun:test';
import type { IngestEvent } from '~core/data-types';
import type { StackFrame } from '~db/schemas';
import { createFingerprint } from './create-fingerprint';

const ctx = 'test';

const frame = (partial: Partial<StackFrame> & Pick<StackFrame, 'filename'>): StackFrame => ({
	in_app: true,
	...partial,
});

const baseEvent = (overrides: Partial<IngestEvent> = {}): IngestEvent => ({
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

describe('createFingerprint', () => {
	test('same bug under different paths, lines, and message noise shares a fingerprint', () => {
		const a = createFingerprint(baseEvent(), ctx);
		const b = createFingerprint(
			baseEvent({
				message: 'User 550e8400-e29b-41d4-a716-446655440000 not found',
				stack_frames: [
					frame({
						filename: '/var/task/src/users/get-user.ts',
						function: 'getUser',
						lineno: 52,
					}),
					frame({
						filename: '/var/task/src/routes/users.ts',
						function: 'handler',
						lineno: 28,
					}),
				],
			}),
			ctx,
		);

		expect(a.fingerprint).toBe(b.fingerprint);
		expect(a.culprit).toBe('src/users/get-user.ts:getUser');
	});

	test('different error type at the same location gets a different fingerprint', () => {
		const a = createFingerprint(baseEvent(), ctx);
		const b = createFingerprint(baseEvent({ type: 'RangeError' }), ctx);
		expect(a.fingerprint).not.toBe(b.fingerprint);
	});

	test('message tier scrubs ints so different user ids share a fingerprint', () => {
		const a = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'boom for user 111',
				stack_frames: [],
			}),
			ctx,
		);
		const b = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'boom for user 222',
				stack_frames: [],
			}),
			ctx,
		);

		expect(a.fingerprint).toBe(b.fingerprint);
		expect(a.tier).toBe('message');
	});

	test('vendor-only stacks use the vendor tier', () => {
		const result = createFingerprint(
			baseEvent({
				stack_frames: [
					frame({
						filename: '/app/node_modules/some-lib/dist/index.js',
						function: 'blowUp',
						lineno: 10,
						in_app: false,
					}),
				],
			}),
			ctx,
		);

		expect(result.tier).toBe('vendor');
	});

	test('trusts client in_app even when path looks like framework output', () => {
		const result = createFingerprint(
			baseEvent({
				stack_frames: [
					frame({
						filename: '/app/.next/server/chunks/123.js',
						function: 'handler',
						lineno: 1,
						in_app: true,
					}),
				],
			}),
			ctx,
		);

		expect(result.tier).toBe('in_app');
		expect(result.culprit).toContain('handler');
	});

	test('fingerprint is version-prefixed', () => {
		const result = createFingerprint(baseEvent(), ctx);
		expect(result.fingerprint.startsWith('v1:')).toBe(true);
		expect(result.fingerprint.length).toBe('v1:'.length + 32);
	});

	test('generic Error at same location with different messages gets different fingerprints', () => {
		const frames = [
			frame({ filename: '/app/src/email/create-email.ts', function: 'createEmail', lineno: 24 }),
		];
		const a = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'Database connection dropped',
				stack_frames: frames,
			}),
			ctx,
		);
		const b = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'Could not create email due to unique index constraint',
				stack_frames: frames,
			}),
			ctx,
		);

		expect(a.fingerprint).not.toBe(b.fingerprint);
	});

	test('generic Error with same parameterized template shares a fingerprint', () => {
		const frames = [
			frame({ filename: '/app/src/users/get-user.ts', function: 'getUser', lineno: 42 }),
		];
		const a = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'User 111 not found',
				stack_frames: frames,
			}),
			ctx,
		);
		const b = createFingerprint(
			baseEvent({
				type: 'Error',
				message: 'User 222 not found',
				stack_frames: frames,
			}),
			ctx,
		);

		expect(a.fingerprint).toBe(b.fingerprint);
	});

	test('specific error type at same location still ignores message', () => {
		const a = createFingerprint(baseEvent({ message: 'foo' }), ctx);
		const b = createFingerprint(baseEvent({ message: 'bar' }), ctx);
		expect(a.fingerprint).toBe(b.fingerprint);
	});

	test('Error with code ignores message for identity', () => {
		const frames = [
			frame({ filename: '/app/src/email/create-email.ts', function: 'createEmail', lineno: 24 }),
		];
		const a = createFingerprint(
			baseEvent({
				type: 'Error',
				code: '23505',
				message: 'unique violation',
				stack_frames: frames,
			}),
			ctx,
		);
		const b = createFingerprint(
			baseEvent({
				type: 'Error',
				code: '23505',
				message: 'other message',
				stack_frames: frames,
			}),
			ctx,
		);

		expect(a.fingerprint).toBe(b.fingerprint);
	});

	test('different error codes at the same location get different fingerprints', () => {
		const frames = [
			frame({ filename: '/app/src/net/connect.ts', function: 'connect', lineno: 12 }),
		];
		const a = createFingerprint(
			baseEvent({
				type: 'Error',
				code: 'ECONNREFUSED',
				message: 'connect failed',
				stack_frames: frames,
			}),
			ctx,
		);
		const b = createFingerprint(
			baseEvent({
				type: 'Error',
				code: 'ETIMEDOUT',
				message: 'connect failed',
				stack_frames: frames,
			}),
			ctx,
		);

		expect(a.fingerprint).not.toBe(b.fingerprint);
	});
});
