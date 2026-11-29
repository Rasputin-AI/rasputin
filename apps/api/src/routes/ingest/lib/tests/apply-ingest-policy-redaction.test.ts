import { describe, expect, test } from 'bun:test';
import { RASPUTIN_REDACTED, RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import type { IngestEvent } from '~core/data-types';
import type { RuntimeExecutionState } from '~db/schemas';
import {
	applyIngestPolicyRedaction,
	applyRuntimeStatePolicyRedaction,
} from '../redact-ingest-secrets/apply-ingest-policy-redaction';
import {
	compileRedactKeys,
	keyIsRedacted,
	propertyNameIsSensitive,
} from '../redact-ingest-secrets/sensitive-captured-key';

const event = (runtimeEvents: RuntimeExecutionState['events']): IngestEvent => ({
	type: 'Error',
	message: 'boom',
	stack_frames: [],
	occurred_at: '2026-10-14T12:00:00.000Z',
	environment: 'production',
	origin: 'server',
	resolution: 'exact',
	release: 'abc123',
	runtime_state: {
		version: RUNTIME_EXECUTION_STATE_VERSION,
		captureProfile: {
			source: 'automatic',
			functionBoundaries: 'full',
			functionValues: 'full',
			timings: 'full',
		},
		executionId: 'exec-1',
		execution: { kind: 'http' },
		functions: [{ functionId: 'fn-1', name: 'work' }],
		events: runtimeEvents,
	},
});

const enter = (args: unknown[]): RuntimeExecutionState['events'][number] => ({
	type: 'function_enter',
	callId: 1,
	functionId: 'fn-1',
	timestampMs: 1,
	args,
});

const capturedArg = (payload: IngestEvent): unknown => {
	const first = payload.runtime_state?.events[0];
	return first && first.type === 'function_enter' ? first.args?.[0] : undefined;
};

describe('sensitive captured key matching', () => {
	test('defaults match compacted names, suffixes, and trailing digits', () => {
		expect(propertyNameIsSensitive('password')).toBe(true);
		expect(propertyNameIsSensitive('PASSWORD2')).toBe(true);
		expect(propertyNameIsSensitive('set-cookie')).toBe(true);
		expect(propertyNameIsSensitive('proxyAuthorization')).toBe(true);
		expect(propertyNameIsSensitive('dbPassword')).toBe(true);
		expect(propertyNameIsSensitive('token')).toBe(false);
		expect(propertyNameIsSensitive('apiKey')).toBe(false);
		expect(propertyNameIsSensitive('authorizationx')).toBe(false);
	});

	test('custom keys fold case, separators, and trailing digits but not suffixes', () => {
		const extra = compileRedactKeys(['customerEmail']);
		expect(keyIsRedacted('customer_email', extra)).toBe(true);
		expect(keyIsRedacted('CUSTOMER_EMAIL_1', extra)).toBe(true);
		expect(keyIsRedacted('customerName', extra)).toBe(false);
		expect(keyIsRedacted('mycustomerEmail', extra)).toBe(false);
	});
});

describe('applyIngestPolicyRedaction', () => {
	test('masks default keys on objects, Maps, instances, and skipped accessors', () => {
		const payload = event([
			enter([
				{
					nested: { password: 'secret-password', refreshToken: 'secret-refresh', ok: true },
					map: {
						__rasputin_type: 'Map',
						entries: [
							['cookie', 'secret-header'],
							['x-api-key', 'visible-header'],
							['user', 'ada'],
						],
					},
					instance: {
						__rasputin_type: 'instance',
						__rasputin_class: 'Credentials',
						password: 'secret-password',
						apiKey: 'secret-api-key',
						id: 7,
					},
					exploding: { password: { __rasputin_type: 'accessor' } },
				},
			]),
		]);
		applyIngestPolicyRedaction([payload], undefined);
		const serialized = capturedArg(payload) as {
			nested: { password: string; refreshToken: string; ok: boolean };
			map: { entries: unknown[] };
			instance: { password: string; apiKey: string; id: number; __rasputin_class: string };
			exploding: { password: string };
		};
		expect(serialized.nested.password).toBe(RASPUTIN_REDACTED);
		expect(serialized.nested.refreshToken).toBe('secret-refresh');
		expect(serialized.nested.ok).toBe(true);
		expect(serialized.map.entries).toContainEqual(['cookie', RASPUTIN_REDACTED]);
		expect(serialized.map.entries).toContainEqual(['x-api-key', 'visible-header']);
		expect(serialized.instance.password).toBe(RASPUTIN_REDACTED);
		expect(serialized.instance.apiKey).toBe('secret-api-key');
		expect(serialized.instance.__rasputin_class).toBe('Credentials');
		expect(serialized.exploding.password).toBe(RASPUTIN_REDACTED);
		expect(JSON.stringify(serialized)).not.toContain('secret-password');
	});

	test('masks whole non-string sensitive values', () => {
		const payload = event([
			enter([
				{
					password: { nested: 'secret-object' },
					secret: 12345,
					cookie: ['a', 'b'],
					ok: true,
				},
			]),
		]);
		applyIngestPolicyRedaction([payload], undefined);
		expect(capturedArg(payload)).toEqual({
			password: RASPUTIN_REDACTED,
			secret: RASPUTIN_REDACTED,
			cookie: RASPUTIN_REDACTED,
			ok: true,
		});
	});

	test('redacts userinfo and sensitive query keys on URL-like fields only', () => {
		const payload = event([
			enter([
				{
					url: 'https://user:hunter2@example.com/login?password=SECRET_PASSWORD&token=SECRET_TOKEN&q=hello',
					connectionUri: 'postgres://app:hunter2@db.internal/app?password=SECRET_DB',
					note: 'postgres://user:hunter2@localhost/db password=guide',
					comment: 'password=SECRET_TEXT',
				},
			]),
		]);
		applyIngestPolicyRedaction([payload], undefined);
		const serialized = capturedArg(payload) as Record<string, string>;
		expect(serialized.url).toBe(
			`https://${RASPUTIN_REDACTED}@example.com/login?password=${RASPUTIN_REDACTED}&token=SECRET_TOKEN&q=hello`,
		);
		expect(serialized.connectionUri).toBe(
			`postgres://${RASPUTIN_REDACTED}@db.internal/app?password=${RASPUTIN_REDACTED}`,
		);
		expect(serialized.note).toContain('hunter2');
		expect(serialized.comment).toBe('password=SECRET_TEXT');
	});

	test('redacts header pairs, array name/value pairs, and escaped user fields', () => {
		const payload = event([
			enter([
				{
					headers: [
						{ name: 'authorization', value: 'Bearer SECRET_BEARER' },
						{ name: 'x-trace', value: 'visible-trace' },
						{ key: 'cookie', value: { nested: true } },
					],
					pairs: ['authorization', 'Bearer SECRET-BEARER-TOKEN', 'x-trace', 'visible'],
					__rasputin_fields: [
						{ name: 'secret', value: 'escaped-secret' },
						{ name: '__rasputin_type', value: 'user-spoof' },
						{ name: 'ok', value: 'kept' },
					],
				},
			]),
		]);
		applyIngestPolicyRedaction([payload], undefined);
		const serialized = capturedArg(payload) as {
			headers: Array<{ name?: string; key?: string; value: unknown }>;
			pairs: unknown[];
			__rasputin_fields: Array<{ name: string; value: unknown }>;
		};
		expect(serialized.headers[0]?.value).toBe(RASPUTIN_REDACTED);
		expect(serialized.headers[1]?.value).toBe('visible-trace');
		expect(serialized.headers[2]?.value).toBe(RASPUTIN_REDACTED);
		expect(serialized.pairs).toEqual(['authorization', RASPUTIN_REDACTED, 'x-trace', 'visible']);
		expect(serialized.__rasputin_fields[0]?.value).toBe(RASPUTIN_REDACTED);
		expect(serialized.__rasputin_fields[1]?.value).toBe('user-spoof');
		expect(serialized.__rasputin_fields[2]?.value).toBe('kept');
	});

	test('applies custom redact_keys on top of defaults', () => {
		const payload = event([
			enter([
				{ customerEmail: 'a@b.c', customerEmail2: 'c@d.e', displayName: 'Ada', token: 'tok' },
			]),
		]);
		applyIngestPolicyRedaction([payload], ['customerEmail']);
		expect(capturedArg(payload)).toEqual({
			customerEmail: RASPUTIN_REDACTED,
			customerEmail2: RASPUTIN_REDACTED,
			displayName: 'Ada',
			token: 'tok',
		});
	});

	test('leaves protocol identities intact', () => {
		const payload = event([
			{
				type: 'function_enter',
				callId: 99,
				functionId: 'fn-secret',
				timestampMs: 1,
				args: [{ password: 'hidden', callId: 99 }],
			},
		]);
		applyIngestPolicyRedaction([payload], undefined);
		const first = payload.runtime_state?.events[0];
		expect(first && first.type === 'function_enter' ? first.callId : undefined).toBe(99);
		expect(first && first.type === 'function_enter' ? first.functionId : undefined).toBe(
			'fn-secret',
		);
		expect(payload.runtime_state?.executionId).toBe('exec-1');
		expect(capturedArg(payload)).toEqual({ password: RASPUTIN_REDACTED, callId: 99 });
	});

	test('masks browser ordinary-object entries including non-string values', () => {
		const payload = event([
			enter([
				{
					kind: 'struct',
					entries: [
						{ key: 'id', value: { kind: 'primitive', value: 'rec_1' } },
						{ key: 'password', value: { kind: 'primitive', value: 'secret' } },
						{ key: 'secret', value: { kind: 'struct', entries: [] } },
						{
							key: 'url',
							value: {
								kind: 'primitive',
								value: 'https://user:hunter2@example.com/path',
							},
						},
					],
				},
			]),
		]);
		applyIngestPolicyRedaction([payload], undefined);
		expect(capturedArg(payload)).toEqual({
			kind: 'struct',
			entries: [
				{ key: 'id', value: { kind: 'primitive', value: 'rec_1' } },
				{ key: 'password', value: { kind: 'redacted' } },
				{ key: 'secret', value: { kind: 'redacted' } },
				{
					key: 'url',
					value: {
						kind: 'primitive',
						value: `https://${RASPUTIN_REDACTED}@example.com/path`,
					},
				},
			],
		});
	});

	test('old clients without redact_keys still get default masking', () => {
		const payload = event([enter([{ password: 'x', token: 'tok' }])]);
		applyIngestPolicyRedaction([payload], undefined);
		expect(capturedArg(payload)).toEqual({ password: RASPUTIN_REDACTED, token: 'tok' });
	});

	test('standalone runtime_state redaction matches ingest events', () => {
		const payload = event([enter([{ password: 'secret', token: 'tok' }])]);
		const state = payload.runtime_state;
		if (!state) throw new Error('expected runtime state');
		applyRuntimeStatePolicyRedaction(state, undefined);
		const first = state.events[0];
		expect(first && first.type === 'function_enter' ? first.args?.[0] : undefined).toEqual({
			password: RASPUTIN_REDACTED,
			token: 'tok',
		});
	});

	test('redacts execution input on ingest', () => {
		const payload = event([]);
		if (!payload.runtime_state) throw new Error('expected runtime state');
		payload.runtime_state.input = { password: 'secret-password', token: 'tok', qty: 2 };
		applyIngestPolicyRedaction([payload], undefined);
		expect(payload.runtime_state.input).toEqual({
			password: RASPUTIN_REDACTED,
			token: 'tok',
			qty: 2,
		});
	});

	test('redacts execution input on standalone runtime_state with custom keys', () => {
		const payload = event([]);
		const state = payload.runtime_state;
		if (!state) throw new Error('expected runtime state');
		state.input = {
			customerEmail: 'a@b.c',
			password: 'secret-password',
			qty: 1,
		};
		applyRuntimeStatePolicyRedaction(state, ['customerEmail']);
		expect(state.input).toEqual({
			customerEmail: RASPUTIN_REDACTED,
			password: RASPUTIN_REDACTED,
			qty: 1,
		});
	});
});
