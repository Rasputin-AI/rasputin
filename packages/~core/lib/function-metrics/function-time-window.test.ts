import { describe, expect, test } from 'bun:test';
import { resolveFunctionTimeWindow } from './function-time-window';

const now = new Date('2026-11-07T12:34:56Z');

describe('function history windows', () => {
	test('keeps short views minute-aligned and long views on UTC calendar days', () => {
		const hourly = resolveFunctionTimeWindow({ range: '1h' }, now)!;
		const monthly = resolveFunctionTimeWindow({ range: '30d' }, now)!;
		const ninetyDays = resolveFunctionTimeWindow({ range: '90d' }, now)!;
		expect(hourly.from.toISOString()).toBe('2026-11-07T11:34:00.000Z');
		expect(monthly.from.toISOString()).toBe('2026-10-09T00:00:00.000Z');
		expect(monthly.to.toISOString()).toBe('2026-11-07T12:34:00.000Z');
		expect(monthly.bucketMinutes).toBe(1440);
		expect(Math.ceil((ninetyDays.to.getTime() - ninetyDays.from.getTime()) / 86_400_000)).toBe(90);
	});

	test('handles midnight without adding an empty current day', () => {
		const window = resolveFunctionTimeWindow({ range: '30d' }, new Date('2026-11-07T00:00:00Z'))!;
		expect(window.from.toISOString()).toBe('2026-10-08T00:00:00.000Z');
		expect((window.to.getTime() - window.from.getTime()) / 86_400_000).toBe(30);
	});

	test('accepts a retained custom day range and rejects partial historical days', () => {
		expect(
			resolveFunctionTimeWindow(
				{ range: 'custom', from: '2026-08-09T00:00:00Z', to: '2026-11-07T00:00:00Z' },
				now,
			),
		).not.toBeNull();
		expect(
			resolveFunctionTimeWindow(
				{ range: 'custom', from: '2026-08-09T01:00:00Z', to: '2026-11-07T00:00:00Z' },
				now,
			),
		).toBeNull();
		expect(
			resolveFunctionTimeWindow(
				{ range: 'custom', from: '2026-08-09T00:00:00Z', to: '2026-11-01T12:00:00Z' },
				now,
			),
		).toBeNull();
	});

	test('enforces bounds, valid dates, future times, and matching frozen windows', () => {
		for (const input of [
			{ range: 'custom' as const },
			{ range: 'custom' as const, from: 'invalid', to: now.toISOString() },
			{ range: 'custom' as const, from: '2025-10-01T00:00:00Z', to: '2026-11-07T00:00:00Z' },
			{ range: 'custom' as const, from: '2026-11-07T00:00:00Z', to: '2026-11-06T00:00:00Z' },
			{ range: 'custom' as const, from: '2026-11-07T00:00:00Z', to: '2026-11-08T00:00:00Z' },
			{ range: '1h' as const, from: '2026-11-01T00:00:00Z' },
		])
			expect(resolveFunctionTimeWindow(input, now)).toBeNull();
	});
});
