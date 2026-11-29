import { describe, expect, test } from 'bun:test';
import { Logger } from './logger';

const fill = (logger: Logger, count: number) => {
	for (let index = 0; index < count; index++) logger.createContext();
};

const loggedUserId = (logger: Logger, contextId: string) => {
	const lines: string[] = [];
	const original = console.info;
	console.info = (line?: unknown) => {
		lines.push(String(line));
	};
	try {
		logger.info('later', contextId);
	} finally {
		console.info = original;
	}
	const body: unknown = JSON.parse(lines[0] ?? '{}');
	if (typeof body !== 'object' || body === null || !('userId' in body)) return undefined;
	return body.userId;
};

describe('logger context cap', () => {
	test('reusing an evicted context id does not keep its fields forever', () => {
		const logger = new Logger();
		const first = logger.createContext();
		logger.populateContext(first, { userId: 'kept' });
		fill(logger, 500);
		logger.populateContext(first, { userId: 'kept' });
		fill(logger, 500);

		expect(logger.contextCount).toBe(500);
		expect(loggedUserId(logger, first)).toBeUndefined();
	});

	test('clearing a missing context does not let the cap drift', () => {
		const logger = new Logger();
		logger.clearContext('missing');
		const first = logger.createContext();
		logger.populateContext(first, { userId: 'first' });
		fill(logger, 500);

		expect(logger.contextCount).toBe(500);
		expect(loggedUserId(logger, first)).toBeUndefined();
	});
});
