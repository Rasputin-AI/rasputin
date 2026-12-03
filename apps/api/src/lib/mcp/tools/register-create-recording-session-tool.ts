import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
	MAX_EXECUTION_RECORDING_COUNT,
	MAX_EXECUTION_RECORDING_DURATION_MS,
	MAX_EXECUTION_RECORDING_KEY_LENGTH,
	MCP_WRITE_SCOPE,
	MIN_EXECUTION_RECORDING_DURATION_MS,
} from '~core/constants';
import { environmentSchema, textIdSchema } from '~db/schemas/schema-primitives';
import { ExecutionRecordingSessions } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { enqueueExpireExecutionRecordingSession } from '~queues';
import type { McpContext } from '../mcp-auth';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project to capture in.'),
	environment: environmentSchema.describe('Environment whose SDK instances should record.'),
	executionKey: z
		.string()
		.min(1)
		.max(MAX_EXECUTION_RECORDING_KEY_LENGTH)
		.describe('Execution key from list_execution_types. Example: http:POST:/checkout'),
	count: z
		.number()
		.int()
		.min(1)
		.max(MAX_EXECUTION_RECORDING_COUNT)
		.optional()
		.describe('How many matching executions to capture. Defaults to 1. Max 60.'),
	durationMs: z
		.number()
		.int()
		.min(MIN_EXECUTION_RECORDING_DURATION_MS)
		.max(MAX_EXECUTION_RECORDING_DURATION_MS)
		.optional()
		.describe(
			'How long the session stays open, in milliseconds. Defaults to 15 minutes. Max 1 hour.',
		),
});

const outputSchema = z.object({
	session: z
		.object({
			id: z.string(),
			executionTypeId: z.string(),
			executionKey: z.string(),
			environment: environmentSchema,
			status: z.literal('active'),
			requestedCount: z.number().int(),
			expiresAt: z.string(),
			url: z.string(),
		})
		.nullable(),
	reason: z
		.enum(['inaccessible', 'invalid_execution_key', 'conflict', 'quota_exceeded'])
		.nullable(),
});

export const registerCreateRecordingSessionTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'create_recording_session',
		{
			description:
				'Start an on-demand recording session for one execution key. The SDK captures the next matching live runs until count or duration is reached. An inaccessible project returns session null. An active session for the same key returns reason conflict. A count above remaining quota returns reason quota_exceeded. Use list_execution_types first. After creating, poll list_execution_recordings.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_WRITE_SCOPE),
			annotations: { readOnlyHint: false, destructiveHint: false },
		},
		async (input) =>
			runMcpTool(context, 'create_recording_session', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { session: null, reason: 'inaccessible' as const };

				const result = await ExecutionRecordingSessions.create({
					createdBy: context.userId,
					projectId: project.id,
					organizationId: project.organizationId,
					environment: input.environment,
					executionKey: input.executionKey,
					count: input.count,
					durationMs: input.durationMs,
				});

				if (result.session) {
					await bumpExecutionRecordingPolicy(input.projectId, input.environment);
					await enqueueExpireExecutionRecordingSession(
						result.session.id,
						new Date(result.session.expiresAt).getTime() - Date.now(),
					);
				}

				return result;
			}),
	);
};
