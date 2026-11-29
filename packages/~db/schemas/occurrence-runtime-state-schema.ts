/** ⚠️ DERIVATION LOCKSTEP with SDK `core/src/create-ingest-event/runtime-execution-state-types.ts`. */
import { z } from 'zod';
import { RUNTIME_EXECUTION_STATE_VERSION } from '~core/constants';
import { dateSchema, runtimeExecutionKindSchema, textIdSchema } from './schema-primitives';

type InstrumentationParamBinding =
	| { kind: 'identifier'; name: string }
	| {
			kind: 'object';
			properties: Array<{ key: string; binding: InstrumentationParamBinding }>;
	  }
	| { kind: 'array'; elements: Array<InstrumentationParamBinding | { kind: 'omitted' }> }
	| { kind: 'rest'; binding: InstrumentationParamBinding }
	| { kind: 'omitted' };

const omittedSchema = z.object({ kind: z.literal('omitted') });

const paramBindingSchema: z.ZodType<InstrumentationParamBinding> = z.lazy(() =>
	z.discriminatedUnion('kind', [
		z.object({ kind: z.literal('identifier'), name: z.string().min(1) }),
		z.object({
			kind: z.literal('object'),
			properties: z.array(
				z.object({
					key: z.string().min(1),
					binding: paramBindingSchema,
				}),
			),
		}),
		z.object({
			kind: z.literal('array'),
			elements: z.array(z.union([paramBindingSchema, omittedSchema])),
		}),
		z.object({ kind: z.literal('rest'), binding: paramBindingSchema }),
		omittedSchema,
	]),
);

const runtimeExecutionRequestSchema = z.object({
	method: z.string().nullable().optional(),
	route: z.string().nullable().optional(),
	status: z.number().nullable().optional(),
});

const runtimeExecutionMetadataSchema = z.object({
	kind: runtimeExecutionKindSchema,
	name: z.string().optional(),
	eventType: z.string().optional(),
	request: runtimeExecutionRequestSchema.optional(),
});

const sourcePositionSchema = z.object({
	packageName: z.string().min(1).optional(),
	packageRelativePath: z.string().min(1),
	repositoryPath: z.string().min(1).optional(),
	line: z.number().int().positive().optional(),
	column: z.number().int().nonnegative().optional(),
});

const runtimeFunctionDefinitionSchema = z.object({
	functionId: z.string().min(1),
	name: z.string().min(1),
	source: sourcePositionSchema.optional(),
	params: z.array(paramBindingSchema).optional(),
	parentAttribution: z.literal('pre_body_parameter_evaluation').optional(),
	moduleIndex: z.number().int().nonnegative().optional(),
	planIndex: z.number().int().nonnegative().optional(),
});

const runtimeProvenanceSchema = z.enum(['observed', 'inferred', 'inferred-ambiguous', 'unlinked']);

const throwLocationSchema = z.object({
	file: z.string(),
	source: sourcePositionSchema.optional(),
	function: z.string().optional(),
	line: z.number().int().optional(),
	column: z.number().int().optional(),
	inApp: z.boolean(),
});

const runtimeExecutionEventSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('function_enter'),
		callId: z.number(),
		functionId: z.string(),
		timestampMs: z.number().optional(),
		args: z.array(z.unknown()).optional(),
		argsOmitted: z.literal(true).optional(),
		parentCallId: z.number().optional(),
		capturedAt: z.enum(['enter', 'throw']).optional(),
		provenance: runtimeProvenanceSchema.optional(),
	}),
	z.object({
		type: z.literal('function_exit'),
		callId: z.number(),
		timestampMs: z.number().optional(),
		durationMs: z.number().optional(),
		returnValue: z.unknown().optional(),
	}),
	z.object({
		type: z.literal('function_throw'),
		callId: z.number(),
		timestampMs: z.number().optional(),
		durationMs: z.number().optional(),
		error: z.unknown().optional(),
		throwLocation: throwLocationSchema.optional(),
	}),
	z.object({
		type: z.literal('function_calls_suppressed'),
		functionId: z.string(),
		parentCallId: z.number().optional(),
		timestampMs: z.number().optional(),
		lastTimestampMs: z.number().optional(),
		suppressedCallCount: z.number(),
		sampledDurationCount: z.number().int().nonnegative().optional(),
		sampledDurationMs: z.number().optional(),
		totalDurationMs: z.number().optional(),
	}),
	z.object({
		type: z.literal('awaited'),
		callId: z.number(),
		timestampMs: z.number().optional(),
		value: z.unknown().optional(),
		omitted: z.literal(true).optional(),
	}),
	z.object({
		type: z.literal('expression_observed'),
		siteId: z.union([z.string(), z.number()]),
		callId: z.number().optional(),
		timestampMs: z.number().optional(),
		value: z.unknown(),
	}),
]);

const runtimeExecutionRecorderMetricsSchema = z.object({
	inlineWallTimeMs: z.number(),
});

export const runtimeExecutionStateSchema = z.object({
	version: z.literal(RUNTIME_EXECUTION_STATE_VERSION),
	captureProfile: z.object({
		source: z.enum(['automatic', 'manual', 'scope-only']),
		functionBoundaries: z.enum(['full', 'partial', 'none']),
		functionValues: z.enum(['full', 'selective', 'none']),
		timings: z.enum(['full', 'partial', 'none']),
	}),
	executionId: z.string(),
	startedAt: z.string().optional(),
	durationMs: z.number().optional(),
	recorder: runtimeExecutionRecorderMetricsSchema.optional(),
	execution: runtimeExecutionMetadataSchema,
	/** One input snapshot for this execution. Independent of function argument capture. */
	input: z.unknown().optional(),
	functions: z.array(runtimeFunctionDefinitionSchema),
	events: z.array(runtimeExecutionEventSchema),
	/** Set when duration sampling left some retained call timings unmeasured. */
	durationSampling: z.object({ policy: z.literal('progressive') }).optional(),
	truncated: z.object({ eventsDropped: z.number() }).optional(),
	capture: z
		.object({
			completeness: z.enum(['partial', 'unavailable']),
			reason: z.enum([
				'process_memory_budget',
				'long_lived_execution_budget',
				'retained_state_evicted',
				'attribution_invariant',
				'plan_disabled_after_attribution_invariant',
				'values_off',
				'helpers_sparse',
				'value_observations_omitted',
				'open_execution_budget',
				'structural_events_truncated',
			]),
			valuesDropped: z.number().optional(),
			eventsDropped: z.number().optional(),
		})
		.optional(),
	buildId: z.string().min(1).optional(), // exact browser compilation; not a Git SHA
	historyLinks: z
		.array(
			z.object({
				executionId: z.string().min(1),
				relationship: z.enum(['observed-write', 'last-observed-write', 'inferred']),
				key: z.string().optional(),
			}),
		)
		.optional(),
	notes: z.array(z.string()).optional(),
});

const occurrenceRuntimeStateSchema = z.object({
	occurrence_id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	schema_version: z.number().int().positive(),
	execution_id: z.string().min(1),
	execution_kind: runtimeExecutionKindSchema,
	execution_duration_ms: z.number().nonnegative(),
	recorder_inline_wall_time_ms: z.number().nonnegative().nullable(),
	event_count: z.number().int().nonnegative(),
	state_bytes: z.number().int().nonnegative(),
	events_truncated: z.boolean(),
	truncated_events_dropped: z.number().int().nonnegative(),
	capture_completeness: z.enum(['complete', 'partial']),
	capture_reason: z.string().nullable(),
	values_dropped_by_memory_budget: z.number().int().nonnegative(),
	events_dropped_by_memory_budget: z.number().int().nonnegative(),
	state: runtimeExecutionStateSchema,
	created_at: dateSchema,
});

export type RuntimeExecutionState = z.infer<typeof runtimeExecutionStateSchema>;
export type OccurrenceRuntimeStateSchema = z.infer<typeof occurrenceRuntimeStateSchema>;
