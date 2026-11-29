import type { CallToolResult } from '@modelcontextprotocol/server';
import { isInsufficientScopeError } from 'better-auth/oauth2';
import { logger } from '~core/logger';
import type { McpContext } from './mcp-auth';

export const toolResult = <T>(data: T): CallToolResult => ({
	structuredContent: data,
	content: [{ type: 'text', text: JSON.stringify(data) }],
});

export const runMcpTool = async <T>(
	context: McpContext,
	tool: string,
	run: () => Promise<T>,
): Promise<CallToolResult> => {
	try {
		return toolResult(await run());
	} catch (error) {
		if (isInsufficientScopeError(error)) throw error;

		logger.error('MCP tool failed', context.contextId, {
			tool,
			error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
		});

		return {
			isError: true,
			content: [{ type: 'text', text: 'The tool failed. Try again.' }],
		};
	}
};
