import {
	type RuntimeExecutionKind,
	runtimeExecutionKindSchema,
} from '~db/schemas/schema-primitives';

export const parseRuntimeExecutionKind = (value: string): RuntimeExecutionKind => {
	const parsed = runtimeExecutionKindSchema.safeParse(value);
	return parsed.success ? parsed.data : 'custom';
};
