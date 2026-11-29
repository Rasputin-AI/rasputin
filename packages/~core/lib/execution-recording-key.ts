import type { RuntimeExecutionKind } from '~db/schemas';
import { MAX_EXECUTION_RECORDING_KEY_LENGTH } from '../constants';

export const RECORDABLE_EXECUTION_KINDS = [
	'http',
	'job',
	'scheduled',
	'custom',
	'serverless',
] as const satisfies RuntimeExecutionKind[];

export type RecordableExecutionKind = (typeof RECORDABLE_EXECUTION_KINDS)[number];

const RECORDABLE_KIND_SET: ReadonlySet<string> = new Set(RECORDABLE_EXECUTION_KINDS);

export type ParsedExecutionKey = {
	kind: string;
	http_method: string | null;
	route: string | null;
	name: string | null;
};

export const isRecordableExecutionKind = (kind: string): kind is RecordableExecutionKind => {
	return RECORDABLE_KIND_SET.has(kind);
};

const boundedKey = (key: string): string | undefined => {
	return key.length > 0 && key.length <= MAX_EXECUTION_RECORDING_KEY_LENGTH ? key : undefined;
};

export const parseExecutionKey = (key: string): ParsedExecutionKey | undefined => {
	if (key.length === 0 || key.length > MAX_EXECUTION_RECORDING_KEY_LENGTH) return undefined;

	if (key.startsWith('http:')) {
		const rest = key.slice(5);
		const colon = rest.indexOf(':');
		if (colon <= 0 || colon === rest.length - 1) return undefined;

		return {
			kind: 'http',
			http_method: rest.slice(0, colon),
			route: rest.slice(colon + 1),
			name: null,
		};
	}

	const colon = key.indexOf(':');
	if (colon <= 0 || colon === key.length - 1) return undefined;

	return {
		kind: key.slice(0, colon),
		http_method: null,
		route: null,
		name: key.slice(colon + 1),
	};
};

export const buildExecutionKey = (input: {
	kind: RecordableExecutionKind;
	httpMethod?: string;
	route?: string;
	name?: string;
}): string | undefined => {
	if (input.kind === 'http') {
		const method = input.httpMethod?.trim().toUpperCase() ?? '';
		const route = input.route?.trim() ?? '';
		if (!method || !route) return undefined;
		if (route.includes('?') || route.includes('://')) return undefined;
		return boundedKey(`http:${method}:${route}`);
	}

	const name = input.name?.trim() ?? '';
	if (!name) return undefined;
	return boundedKey(`${input.kind}:${name}`);
};
