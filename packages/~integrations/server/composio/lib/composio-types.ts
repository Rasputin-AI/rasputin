export type ComposioConnectState = {
	organizationId: string;
	userId: string;
	toolkitSlug: string;
	displayName: string;
	returnTo: string;
	exp: number;
};

export type ToolkitRecord = {
	slug: string;
	name: string;
	meta?: {
		description?: string;
		logo?: string;
	};
	authSchemes?: string[];
	composioManagedAuthSchemes?: string[];
	authConfigDetails?: { mode: string }[];
};
