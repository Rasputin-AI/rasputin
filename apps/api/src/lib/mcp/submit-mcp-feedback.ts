import { COOL_ALERTS_SLACK_MENTIONS, SLACK_ALERT_CHANNELS } from '~core/constants';
import type { McpFeedbackKind } from '~db/schemas/mcp-feedback-schema';
import { McpFeedback } from '~db/services';
import env from '~env';
import { Slack } from '~integrations/server';

export const submitMcpFeedback = async (input: {
	userId: string;
	clientId: string;
	contextId: string;
	kind: McpFeedbackKind;
	tryingToDo: string;
	tool?: string;
	suggestedShape?: string;
	details?: string;
}): Promise<{ submitted: boolean; reason: 'rate_limited' | null }> => {
	const result = await McpFeedback.createForUser({
		userId: input.userId,
		clientId: input.clientId,
		kind: input.kind,
		tryingToDo: input.tryingToDo,
		tool: input.tool,
		suggestedShape: input.suggestedShape,
		details: input.details,
	});

	if (!result.submitted) return { submitted: false, reason: 'rate_limited' };

	const lines = [
		env.ENVIRONMENT === 'prod' ? COOL_ALERTS_SLACK_MENTIONS : '',
		'MCP feedback',
		`id ${result.id}`,
		`user ${input.userId}`,
		`client ${input.clientId}`,
		`kind ${input.kind}`,
		`trying to: ${input.tryingToDo}`,
	];

	if (input.tool) lines.push(`tool: ${input.tool}`);
	if (input.suggestedShape) lines.push(`suggested: ${input.suggestedShape}`);
	if (input.details) lines.push(`details: ${input.details}`);

	void Slack.sendToInternalChannel(
		SLACK_ALERT_CHANNELS.COOL_ALERTS_CHANNEL_ID,
		lines.filter((line) => line.length > 0).join('\n'),
		input.contextId,
	);

	return { submitted: true, reason: null };
};
