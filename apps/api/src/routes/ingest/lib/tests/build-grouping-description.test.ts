import { describe, expect, test } from 'bun:test';
import type { IngestEvent } from '~core/data-types';
import { buildGroupingDescription } from '../error-grouping/semantic/build-grouping-description';

describe('buildGroupingDescription', () => {
	test('keeps field names that fingerprint parameterization would swallow', () => {
		const event: IngestEvent = {
			type: 'ValidationError',
			message: 'Expected string for addressLine1, got number',
			stack_frames: [
				{ filename: '/app/src/users.ts', function: 'createUser', in_app: true, lineno: 10 },
			],
			occurred_at: '2026-09-26T12:00:00.000Z',
			environment: 'production',
			origin: 'server',
			resolution: 'exact',
			release: 'abc',
			request: { method: 'POST', route: '/users' },
			code: 'VALIDATION',
		};
		const description = buildGroupingDescription(event, 't');
		expect(description).toContain('addressLine1');
		expect(description).toContain('route: /users');
		expect(description).toContain('method: POST');
		expect(description).toContain('src/users.ts:createUser:10');
	});

	test('splits the same validation error on different routes', () => {
		const base: IngestEvent = {
			type: 'ValidationError',
			message: 'Expected string for addressLine1, got number',
			stack_frames: [
				{ filename: '/app/src/elysia.ts', function: 'handler', in_app: true, lineno: 10 },
			],
			occurred_at: '2026-09-26T12:00:00.000Z',
			environment: 'production',
			origin: 'server',
			resolution: 'exact',
			release: 'abc',
			code: 'VALIDATION',
		};
		const checkout = buildGroupingDescription(
			{ ...base, request: { method: 'POST', route: '/checkout' } },
			't',
		);
		const profile = buildGroupingDescription(
			{ ...base, request: { method: 'POST', route: '/profile' } },
			't',
		);
		expect(checkout).toContain('route: /checkout');
		expect(profile).toContain('route: /profile');
		expect(checkout).not.toBe(profile);
	});

	test('splits the same error on different throw lines', () => {
		const atLine = (lineno: number): IngestEvent => ({
			type: 'TypeError',
			message: 'Cannot read properties of undefined',
			stack_frames: [
				{ filename: '/app/src/users.ts', function: 'handle', in_app: true, lineno, colno: 4 },
			],
			occurred_at: '2026-09-26T12:00:00.000Z',
			environment: 'production',
			origin: 'server',
			resolution: 'exact',
			release: 'abc',
			request: { method: 'GET', route: '/users' },
		});
		const line10 = buildGroupingDescription(atLine(10), 't');
		const line42 = buildGroupingDescription(atLine(42), 't');
		expect(line10).toContain('src/users.ts:handle:10:4');
		expect(line42).toContain('src/users.ts:handle:42:4');
		expect(line10).not.toBe(line42);
	});
});
