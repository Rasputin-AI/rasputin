/**
 * Identity keys and batch bytes are SHA-256 of this encoding. It matches
 * `@rasputin-ai/core` `canonicalJson`: sorted keys, undefined omitted, -0 as 0.
 */
const sortedKeys = (value: Record<string, unknown>): string[] => Object.keys(value).sort();

const ownRecord = (value: object): Record<string, unknown> => {
	const record: Record<string, unknown> = {};
	for (const key of Object.keys(value)) record[key] = Reflect.get(value, key);
	return record;
};

export const canonicalJson = (value: unknown): string => {
	if (value === null) return 'null';

	switch (typeof value) {
		case 'boolean':
			return value ? 'true' : 'false';
		case 'number':
			if (!Number.isFinite(value)) return 'null';
			if (Object.is(value, -0)) return '0';
			return String(value);
		case 'string':
			return JSON.stringify(value);
		case 'undefined':
			return 'null';
		default:
			break;
	}

	if (Array.isArray(value)) {
		return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
	}

	if (typeof value === 'object') {
		const record = ownRecord(value);
		const fields = sortedKeys(record)
			.filter((key) => record[key] !== undefined)
			.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`);
		return `{${fields.join(',')}}`;
	}

	return 'null';
};
