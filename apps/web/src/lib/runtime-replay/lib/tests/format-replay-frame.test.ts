import { describe, expect, test } from 'bun:test';
import { replayFrameOutcomeLabel } from '../format-replay-frame';

describe('replayFrameOutcomeLabel', () => {
	test('only completed returns look successful', () => {
		expect(replayFrameOutcomeLabel('return')).toBe('returned');
		expect(replayFrameOutcomeLabel('throw')).toBe('threw');
		expect(replayFrameOutcomeLabel('open')).toBe('No completion recorded');
	});
});
