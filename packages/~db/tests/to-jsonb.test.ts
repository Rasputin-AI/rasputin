import { describe, expect, test } from 'bun:test';
import { rasputinRedacted } from '~core/lib/runtime-derivation/rasputin-wire-tag';
import { toJsonbJson } from '../helpers/to-jsonb';

describe('toJsonbJson', () => {
	test('strips NULs so jsonb persist does not fail with 22P05', () => {
		const json = toJsonbJson({ msg: 'hello\u0000world' });
		expect(json).not.toContain('\\u0000');
		expect(JSON.parse(json)).toEqual({ msg: 'helloworld' });
	});

	test('leaves tagged holes unchanged', () => {
		const json = toJsonbJson({ hole: rasputinRedacted() });
		expect(json).not.toContain('\\u0000');
		expect(JSON.parse(json)).toEqual({ hole: rasputinRedacted() });
	});

	test('does not break JSON when a string contains the characters \\u0000', () => {
		const json = toJsonbJson({ msg: "replaceAll('\\u0000', '')" });
		expect(() => JSON.parse(json)).not.toThrow();
		expect(JSON.parse(json)).toEqual({ msg: "replaceAll('\\u0000', '')" });
	});
});
