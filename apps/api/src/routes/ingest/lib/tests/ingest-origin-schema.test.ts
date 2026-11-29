import { describe, expect, test } from 'bun:test';
import { IngestEvent, IngestSummary } from '@schemas';
import { Value } from '@sinclair/typebox/value';

const event = {
	type: 'Error',
	message: 'boom',
	stack_frames: [],
	occurred_at: '2026-11-25T00:00:00.000Z',
	environment: 'production',
	origin: 'server',
	resolution: 'none',
	release: 'abc123',
};

const summary = {
	count: 1,
	window_start: '2026-11-25T00:00:00.000Z',
	window_end: '2026-11-25T00:01:00.000Z',
	type: 'Error',
	message: 'boom',
	stack_frames: [],
	environment: 'production',
	origin: 'server',
	resolution: 'none',
	release: 'abc123',
};

describe('ingest origin schema', () => {
	test('accepts server origin on events and summaries', () => {
		expect(Value.Check(IngestEvent, event)).toBe(true);
		expect(Value.Check(IngestSummary, summary)).toBe(true);
	});

	test('rejects client origin on events and summaries', () => {
		expect(Value.Check(IngestEvent, { ...event, origin: 'client' })).toBe(false);
		expect(Value.Check(IngestSummary, { ...summary, origin: 'client' })).toBe(false);
	});
});
