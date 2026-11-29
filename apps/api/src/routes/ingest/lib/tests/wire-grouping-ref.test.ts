import { describe, expect, test } from 'bun:test';
import { wireGroupingRef } from '../error-grouping/grouping-refs/wire-grouping-ref';

describe('wireGroupingRef', () => {
	test('keeps a hyphenated UUID', () => {
		expect(wireGroupingRef('3d1c0a7e-6b8f-4c2a-9e11-7a4b2c8d9e01')).toBe(
			'3d1c0a7e-6b8f-4c2a-9e11-7a4b2c8d9e01',
		);
		expect(wireGroupingRef('  3D1C0A7E-6B8F-4C2A-9E11-7A4B2C8D9E01  ')).toBe(
			'3D1C0A7E-6B8F-4C2A-9E11-7A4B2C8D9E01',
		);
	});

	test('treats missing empty and non-UUID values as absent', () => {
		expect(wireGroupingRef(undefined)).toBeUndefined();
		expect(wireGroupingRef('')).toBeUndefined();
		expect(wireGroupingRef('   ')).toBeUndefined();
		expect(wireGroupingRef('abc')).toBeUndefined();
		expect(wireGroupingRef('3d1c0a7e6b8f4c2a9e117a4b2c8d9e01')).toBeUndefined();
	});
});
