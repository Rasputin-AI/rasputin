import { buildLaunchInvestigationCustomId } from '~core/constants';
import type { SlackAlertBlock, SlackButtonElement } from './render-slack-alert';

export const buildErrorAlertSlackBlocks = (input: {
	errorGroupId: string;
	viewUrl: string;
	includeLaunch: boolean;
}): SlackAlertBlock[] => {
	const elements: SlackButtonElement[] = [
		{
			type: 'button',
			text: { type: 'plain_text', text: 'View in Rasputin' },
			action_id: 'view-in-rasputin',
			url: input.viewUrl,
		},
	];

	if (input.includeLaunch) {
		elements.push({
			type: 'button',
			text: { type: 'plain_text', text: 'Launch investigation' },
			action_id: buildLaunchInvestigationCustomId(input.errorGroupId),
			style: 'primary',
		});
	}

	return [{ type: 'actions', elements }];
};
