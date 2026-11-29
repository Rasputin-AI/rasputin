import { describe, expect, test } from 'bun:test';
import { matchFixInCommitRange } from './match-fix-in-commit-range';

const investigationId = 'inv-abc';
describe('matchFixInCommitRange', () => {
	test.each([
		'fix: checkout timeout\n\nRasputin-Fix: inv-abc',
		'Fix checkout timeout [Rasputin-Fix: inv-abc] (#42)',
		'Fix checkout timeout\n\nPR description\nRasputin-Fix: inv-abc',
	])('finds the marker preserved in a deployed commit: %s', (message) => {
		expect(
			matchFixInCommitRange({ investigationId, commits: [{ sha: 'deployed-sha', message }] }),
		).toEqual({ via: 'marker' });
	});
	test('does not match another investigation or a bare PR reference', () => {
		expect(
			matchFixInCommitRange({
				investigationId,
				commits: [
					{ sha: 'other', message: 'Rasputin-Fix: inv-other' },
					{ sha: 'pr', message: 'Fix checkout timeout (#42)' },
				],
			}),
		).toBeNull();
	});
	test('does not resolve when no deployed commit contains the marker', () => {
		expect(matchFixInCommitRange({ investigationId, commits: [] })).toBeNull();
	});
});
