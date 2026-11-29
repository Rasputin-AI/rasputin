import type { APIActionRowComponent, APIButtonComponent } from 'discord-api-types/v10';

export type DiscordMessageComponents = APIActionRowComponent<APIButtonComponent>[];

export type DiscordConnectState = {
	organizationId: string;
	userId: string;
	returnTo: string;
	exp: number;
};

export type DiscordGuild = {
	id: string;
	name: string;
	icon: string | null;
};
