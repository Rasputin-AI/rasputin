import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { findOccurrenceRuntimeState } from '../queries/find-occurrence-runtime-state';
import { runMcpTool } from '../tool-result';

type RuntimeStateResult = {
	runtimeState: unknown;
	reason: 'occurrence_not_found' | 'runtime_state_missing' | null;
};

const inputSchema = z.object({
	errorGroupId: textIdSchema.describe('Error group that owns the occurrence.'),
	occurrenceId: textIdSchema.describe('Occurrence whose captured runtime state to load.'),
});

const outputSchema = z.object({
	runtimeState: z
		.unknown()
		.nullable()
		.describe('Captured runtime execution state, or null if missing.'),
	reason: z.enum(['occurrence_not_found', 'runtime_state_missing']).nullable(),
});

const loadRuntimeState = async (input: {
	userId: string;
	errorGroupId: string;
	occurrenceId: string;
}): Promise<RuntimeStateResult> => {
	const occurrence = await findOccurrenceRuntimeState(input);
	if (!occurrence) return { runtimeState: null, reason: 'occurrence_not_found' };
	if (!occurrence.runtimeState) {
		return { runtimeState: null, reason: 'runtime_state_missing' };
	}

	return { runtimeState: occurrence.runtimeState, reason: null };
};

export const registerGetOccurrenceRuntimeStateTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_occurrence_runtime_state',
		{
			description:
				'Fetch the captured runtime state for one occurrence. The payload can be large. Returns null with a reason if the occurrence or capture is missing.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_occurrence_runtime_state', () =>
				loadRuntimeState({
					userId: context.userId,
					errorGroupId: input.errorGroupId,
					occurrenceId: input.occurrenceId,
				}),
			),
	);
};
