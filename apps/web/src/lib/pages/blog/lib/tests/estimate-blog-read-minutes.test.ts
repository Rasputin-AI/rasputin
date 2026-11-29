import { expect, test } from 'bun:test';
import { estimateBlogReadMinutes } from '../estimate-blog-read-minutes';

const words = (count: number) => Array.from({ length: count }, () => 'word').join(' ');

test('rounds word count to at least one minute at 200 words per minute', () => {
	expect(estimateBlogReadMinutes('')).toBe(1);
	expect(estimateBlogReadMinutes(words(100))).toBe(1);
	expect(estimateBlogReadMinutes(words(200))).toBe(1);
	expect(estimateBlogReadMinutes(words(300))).toBe(2);
});
