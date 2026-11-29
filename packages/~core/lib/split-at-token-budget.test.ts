import { describe, expect, test } from 'bun:test';
import {
	estimateJsonTokens,
	packByTokenBudget,
	splitAtTokenBudget,
	TOKEN_BUDGET_HEADROOM,
} from './split-at-token-budget';

describe('splitAtTokenBudget', () => {
	test('returns empty sides for an empty list', () => {
		expect(splitAtTokenBudget([], { maxTokens: 100, headroom: 0 })).toEqual({
			kept: [],
			rest: [],
		});
	});

	test('keeps a prefix of array elements and leaves the rest intact', () => {
		const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];
		const { kept, rest } = splitAtTokenBudget(rows, {
			maxTokens: estimateJsonTokens([rows[0], rows[1]]),
			headroom: 0,
		});
		expect(kept).toEqual([{ id: 1 }, { id: 2 }]);
		expect(rest).toEqual([{ id: 3 }]);
		expect(kept[0]).toBe(rows[0]);
		expect(kept[1]).toBe(rows[1]);
		expect(rest[0]).toBe(rows[2]);
		expect([...kept, ...rest]).toEqual(rows);
	});

	test('keeps an oversized first item whole instead of splitting it', () => {
		const huge = { blob: 'x'.repeat(400) };
		const next = { id: 2 };
		const { kept, rest } = splitAtTokenBudget([huge, next], {
			maxTokens: 10,
			headroom: 0,
		});
		expect(kept).toEqual([huge]);
		expect(kept[0]).toBe(huge);
		expect(rest).toEqual([next]);
		expect(rest[0]).toBe(next);
	});

	test('applies headroom so the kept payload stays under the advertised max', () => {
		const item = 'a'.repeat(30);
		const rawTokens = estimateJsonTokens([item]);
		const maxTokens = Math.ceil(rawTokens / (1 - TOKEN_BUDGET_HEADROOM));
		const { kept, rest } = splitAtTokenBudget([item, item], {
			maxTokens,
			payload: (taken) => taken,
		});
		expect(kept).toEqual([item]);
		expect(rest).toEqual([item]);
		expect(estimateJsonTokens(kept)).toBeLessThanOrEqual(
			Math.floor(maxTokens * (1 - TOKEN_BUDGET_HEADROOM)),
		);
	});

	test('stops at the tightest of several payload budgets', () => {
		const items = ['one', 'two', 'three'];
		const { kept, rest } = splitAtTokenBudget(items, [
			{ maxTokens: 10_000, headroom: 0, payload: (taken) => taken },
			{
				maxTokens: estimateJsonTokens(['one']),
				headroom: 0,
				payload: (taken) => taken,
			},
		]);
		expect(kept).toEqual(['one']);
		expect(rest).toEqual(['two', 'three']);
	});
});

describe('packByTokenBudget', () => {
	test('packs every item across batches without dropping or mutating entries', () => {
		const rows = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }];
		const oneRow = estimateJsonTokens([rows[0]]);
		const batches = packByTokenBudget(rows, { maxTokens: oneRow, headroom: 0 });
		expect(batches.length).toBeGreaterThan(1);
		expect(batches.flat()).toEqual(rows);
		expect(batches.flat()[0]).toBe(rows[0]);
		expect(batches.every((batch) => batch.length >= 1)).toBe(true);
	});
});
