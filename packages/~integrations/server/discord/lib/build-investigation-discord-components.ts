import {
	type APIActionRowComponent,
	type APIButtonComponent,
	ButtonStyle,
	ComponentType,
} from 'discord-api-types/v10';
import { buildInvestigationUrl } from '~core/lib';

export const buildInvestigationDiscordComponents = (input: {
	investigationId: string;
	viewUrl?: string;
}): APIActionRowComponent<APIButtonComponent>[] => [
	{
		type: ComponentType.ActionRow,
		components: [
			{
				type: ComponentType.Button,
				style: ButtonStyle.Link,
				label: 'View in Rasputin',
				url: input.viewUrl ?? buildInvestigationUrl(input.investigationId),
			},
		],
	},
];
