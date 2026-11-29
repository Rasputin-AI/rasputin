import { buildInvestigationUrl } from '~core/lib';
import type { SlackAlertBlock } from './render-slack-alert';

export const buildInvestigationSlackBlocks = (input: {
	investigationId: string;
	viewUrl?: string;
}): SlackAlertBlock[] => [
	{
		type: 'actions',
		elements: [
			{
				type: 'button',
				text: { type: 'plain_text', text: 'View in Rasputin' },
				action_id: 'view-in-rasputin',
				url: input.viewUrl ?? buildInvestigationUrl(input.investigationId),
			},
		],
	},
];
