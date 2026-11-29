import { describe, expect, test } from 'bun:test';
import type { StackFrame } from '~db/schemas';
import { formatTopFrames } from '../format-top-frames';

const frame = (partial: Partial<StackFrame> & Pick<StackFrame, 'filename'>): StackFrame => ({
	in_app: true,
	...partial,
});

describe('formatTopFrames', () => {
	test('prefers in-app frames and caps at four labels', () => {
		const frames = [
			frame({ filename: '/app/node_modules/elysia/index.js', function: 'handle', in_app: false }),
			frame({ filename: '/app/src/checkout.ts', function: 'pay' }),
			frame({ filename: '/app/src/session.ts', function: 'getUser' }),
			frame({ filename: '/app/src/db.ts', function: 'query' }),
			frame({ filename: '/app/src/util.ts', function: 'wrap' }),
		];

		expect(formatTopFrames(frames)).toEqual([
			'checkout.ts:pay',
			'session.ts:getUser',
			'db.ts:query',
			'util.ts:wrap',
		]);
	});

	test('falls back to vendor frames when none are in-app', () => {
		const frames = [
			frame({
				filename: '/app/node_modules/lib/index.js',
				function: 'blowUp',
				in_app: false,
			}),
		];

		expect(formatTopFrames(frames)).toEqual(['index.js:blowUp']);
	});
});
