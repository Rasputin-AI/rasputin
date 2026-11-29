export type SlackConnectState = {
	organizationId: string;
	userId: string;
	returnTo: string;
	exp: number;
};

export type SlackOAuthAccess = {
	teamId: string;
	teamName: string;
	botUserId: string;
	botToken: string;
};
