export type McpConsentContext =
	| { type: 'invalid' }
	| {
			type: 'ready';
			account: {
				email: string;
				name: string;
			};
			client: {
				name: string | null;
				redirectHost: string;
				logoUri: string | null;
			};
			canRead: boolean;
			canWrite: boolean;
			continuedAccess: boolean;
	  };
