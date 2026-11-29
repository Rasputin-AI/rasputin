import { McpServer } from '@modelcontextprotocol/server';
import type { McpContext } from './mcp-auth';
import { registerCreateRecordingSessionTool } from './tools/register-create-recording-session-tool';
import { registerGetErrorGroupTool } from './tools/register-get-error-group-tool';
import { registerGetExecutionMetricsTool } from './tools/register-get-execution-metrics-tool';
import { registerGetExecutionRecordingTool } from './tools/register-get-execution-recording-tool';
import { registerGetFunctionMetricsTool } from './tools/register-get-function-metrics-tool';
import { registerGetInvestigationConversationTool } from './tools/register-get-investigation-conversation-tool';
import { registerGetInvestigationTool } from './tools/register-get-investigation-tool';
import { registerGetMetricsSchemaTool } from './tools/register-get-metrics-schema-tool';
import { registerGetOccurrenceRuntimeStateTool } from './tools/register-get-occurrence-runtime-state-tool';
import { registerGetOnboardingSkillTool } from './tools/register-get-onboarding-skill-tool';
import { registerListErrorGroupsTool } from './tools/register-list-error-groups-tool';
import { registerListExecutionRecordingsTool } from './tools/register-list-execution-recordings-tool';
import { registerListExecutionTypesTool } from './tools/register-list-execution-types-tool';
import { registerListFunctionsTool } from './tools/register-list-functions-tool';
import { registerListOccurrencesTool } from './tools/register-list-occurrences-tool';
import { registerListOrganizationsTool } from './tools/register-list-organizations-tool';
import { registerListProjectsTool } from './tools/register-list-projects-tool';
import { registerQueryMetricsTool } from './tools/register-query-metrics-tool';
import { registerSubmitFeedbackTool } from './tools/register-submit-feedback-tool';

export const createRasputinMcpServer = (context: McpContext) => {
	const server = new McpServer(
		{ name: 'rasputin', version: '1.0.0' },
		{ capabilities: { tools: {} } },
	);

	registerGetOnboardingSkillTool(server, context);
	registerListOrganizationsTool(server, context);
	registerListProjectsTool(server, context);
	registerListErrorGroupsTool(server, context);
	registerGetErrorGroupTool(server, context);
	registerListOccurrencesTool(server, context);
	registerGetOccurrenceRuntimeStateTool(server, context);
	registerGetInvestigationTool(server, context);
	registerGetInvestigationConversationTool(server, context);
	registerListExecutionTypesTool(server, context);
	registerGetExecutionMetricsTool(server, context);
	registerListFunctionsTool(server, context);
	registerGetFunctionMetricsTool(server, context);
	registerGetMetricsSchemaTool(server, context);
	registerQueryMetricsTool(server, context);
	registerCreateRecordingSessionTool(server, context);
	registerListExecutionRecordingsTool(server, context);
	registerGetExecutionRecordingTool(server, context);
	registerSubmitFeedbackTool(server, context);

	return server;
};
