import { describe, expect, test } from 'bun:test';
import { replayValueProvenanceLabel, replayValueVerified } from './replay-value-provenance';

describe('replayValueProvenanceLabel', () => {
	test('labels provenance without replacing captured values', () => {
		expect(replayValueProvenanceLabel({ origin: 'captured', completeness: 'exact' })).toBe(
			'captured',
		);
		expect(replayValueProvenanceLabel({ origin: 'captured', completeness: 'partial' })).toBe(
			'partially captured',
		);
		expect(replayValueProvenanceLabel({ origin: 'unavailable' })).toBe('unavailable');
		expect(replayValueProvenanceLabel({ origin: 'captured', completeness: 'unavailable' })).toBe(
			'unavailable',
		);
	});

	test('marks exact captured values as verified', () => {
		expect(replayValueVerified({ origin: 'captured', completeness: 'exact' })).toBe(true);
		expect(replayValueVerified({ origin: 'captured', completeness: 'partial' })).toBe(false);
		expect(replayValueVerified({ origin: 'captured', completeness: 'unavailable' })).toBe(false);
	});
});
