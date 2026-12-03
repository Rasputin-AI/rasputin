import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import {
	environmentSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { getRecording } from '../queries/get-recording';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project that owns the recording.'),
	recordingId: textIdSchema.describe('Recording id from list_execution_recordings.'),
});

const outputSchema = z.object({
	recording: z
		.object({
			id: z.string(),
			executionKey: z.string(),
			environment: environmentSchema,
			kind: runtimeExecutionKindSchema,
			outcome: z.enum(['success', 'error']),
			requestMethod: z.string().nullable(),
			requestStatus: z.number().int().nullable(),
			durationMs: z.number().nullable(),
			release: z.string(),
			createdAt: z.string(),
			runtimeState: z
				.unknown()
				.nullable()
				.describe('Captured runtime execution state, or null if it could not be parsed.'),
			url: z.string(),
		})
		.nullable(),
	reason: z.enum(['not_found', 'invalid_runtime_state']).nullable(),
});

export const registerGetExecutionRecordingTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_execution_recording',
		{
			description:
				'Fetch one execution recording, including captured runtime state. The payload can be large. Returns null with a reason if it is inaccessible or the capture is invalid.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_execution_recording', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { recording: null, reason: 'not_found' as const };

				return getRecording({
					organizationId: project.organizationId,
					projectId: project.id,
					recordingId: input.recordingId,
				});
			}),
	);
};
