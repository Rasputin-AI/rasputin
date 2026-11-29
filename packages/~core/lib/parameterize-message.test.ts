import { describe, expect, test } from 'bun:test';
import { parameterizeGroupingMessage, parameterizeMessage } from './parameterize-message';

const ctx = 'test';

describe('parameterizeGroupingMessage', () => {
	test('keeps field names that the id token would otherwise swallow', () => {
		const message = 'Expected string for addressLine1, got number';
		expect(parameterizeMessage(message, ctx)).toBe('Expected string for <id>, got number');
		expect(parameterizeGroupingMessage(message, ctx)).toBe(
			'Expected string for addressLine1, got number',
		);
	});

	test('still scrubs uuids and ints', () => {
		expect(
			parameterizeGroupingMessage(
				'User 550e8400-e29b-41d4-a716-446655440000 not found after 12 retries',
				ctx,
			),
		).toBe('User <uuid> not found after <int> retries');
	});
});
