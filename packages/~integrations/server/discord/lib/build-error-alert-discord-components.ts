import {
	type APIActionRowComponent,
	type APIButtonComponent,
	ButtonStyle,
	ComponentType,
} from 'discord-api-types/v10';
import { buildLaunchInvestigationCustomId } from '~core/constants';

export const buildErrorAlertDiscordComponents = (input: {
	errorGroupId: string;
	viewUrl: string;
	includeLaunch: boolean;
}): APIActionRowComponent<APIButtonComponent>[] => {
	const components: APIButtonComponent[] = [
		{
			type: ComponentType.Button,
			style: ButtonStyle.Link,
			label: 'View in Rasputin',
			url: input.viewUrl,
		},
	];

	if (input.includeLaunch) {
		components.push({
			type: ComponentType.Button,
			style: ButtonStyle.Primary,
			label: 'Launch investigation',
			custom_id: buildLaunchInvestigationCustomId(input.errorGroupId),
		});
	}

	return [{ type: ComponentType.ActionRow, components }];
};
