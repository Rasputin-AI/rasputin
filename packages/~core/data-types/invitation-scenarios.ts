export type InviteDetails = {
	id: string;
	email: string;
	role: string | null;
	organizationName: string;
	organizationSlug: string;
	expiresAt: string;
};

export type InviteScenario =
	| { type: 'invalid' }
	| { type: 'expired' }
	| { type: 'already_accepted' }
	| { type: 'cancelled' }
	| {
			type: 'wrong_account';
			loggedInEmail: string;
			inviteEmail: string;
			invitation: InviteDetails;
	  }
	| { type: 'needs_login'; accountExists: boolean; invitation: InviteDetails }
	| { type: 'already_member'; organizationSlug: string };
