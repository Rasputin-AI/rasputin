import { describe, expect, test } from 'bun:test';
import { executionRecordingSessionSeenKey } from '~core/constants';
import {
	createMemoryStringCache,
	createUnavailableStringCache,
} from '../../../../lib/tests/string-cache-test-helpers';
import { markExecutionRecordingSessionsSeen } from '../execution-recording/mark-execution-recording-sessions-seen';

const later = (ms: number) => new Date(Date.now() + ms).toISOString();

describe('markExecutionRecordingSessionsSeen', () => {
	test('the first sync that returns a session is the only one that reports it as new', async () => {
		const cache = createMemoryStringCache();
		const session = {
			id: 's1',
			execution_key: 'http:GET:/checkout',
			expires_at: later(60_000),
		};

		const first = await markExecutionRecordingSessionsSeen({
			cache,
			environment: 'production',
			now: new Date(),
			sessions: [session],
		});
		const second = await markExecutionRecordingSessionsSeen({
			cache,
			environment: 'production',
			now: new Date(),
			sessions: [session],
		});

		expect(first).toEqual([
			{
				execution_key: 'http:GET:/checkout',
				environment: 'production',
				kind: 'session_seen',
			},
		]);
		expect(second).toEqual([]);
		expect(await cache.get(executionRecordingSessionSeenKey('s1'))).toBe('1');
	});

	test('expired sessions are not marked', async () => {
		const cache = createMemoryStringCache();

		const newlySeen = await markExecutionRecordingSessionsSeen({
			cache,
			environment: 'production',
			now: new Date(),
			sessions: [
				{
					id: 's1',
					execution_key: 'http:GET:/checkout',
					expires_at: later(-1_000),
				},
			],
		});

		expect(newlySeen).toEqual([]);
		expect(await cache.get(executionRecordingSessionSeenKey('s1'))).toBeNull();
	});

	test('an unavailable cache does not report a session as seen', async () => {
		const newlySeen = await markExecutionRecordingSessionsSeen({
			cache: createUnavailableStringCache(),
			environment: 'production',
			now: new Date(),
			sessions: [
				{
					id: 's1',
					execution_key: 'http:GET:/checkout',
					expires_at: later(60_000),
				},
			],
		});

		expect(newlySeen).toEqual([]);
	});
});
