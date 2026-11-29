import { describe, expect, test } from 'bun:test';
import { replaySourcePathsEqual, throwLineForOpenSource } from './replay-source-path';

describe('replaySourcePathsEqual', () => {
	test('treats remapped stack prefixes as the same file', () => {
		expect(
			replaySourcePathsEqual(
				'apps/web/src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
				'src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
			),
		).toBe(true);
		expect(
			replaySourcePathsEqual(
				'src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
				'app/web/src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
			),
		).toBe(true);
	});

	test('does not match a generated chunk to a remapped source', () => {
		expect(
			replaySourcePathsEqual(
				'assets/app.js',
				'src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
			),
		).toBe(false);
		expect(replaySourcePathsEqual('app.js', 'src/app.js')).toBe(false);
	});
});

describe('throwLineForOpenSource', () => {
	test('keeps the throw gutter when the open file is the same path with a prefix', () => {
		expect(
			throwLineForOpenSource({ path: 'apps/web/src/checkout.ts', line: 58 }, 'src/checkout.ts'),
		).toBe(58);
	});
});
