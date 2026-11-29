import { isEmail } from '~utils/form-validators';

const maxInviteEmails = 10;

export const parseInviteEmails = (value: string): string[] => {
	const emails: string[] = [];
	const seen = new Set<string>();

	for (const part of value.split(',')) {
		const email = part.trim().toLowerCase();
		if (!email || seen.has(email)) continue;
		seen.add(email);
		emails.push(email);
	}

	return emails;
};

export const inviteEmailsError = (emails: string[]): string | undefined => {
	if (emails.length === 0) return 'Required';
	if (emails.length > maxInviteEmails) return 'You can invite at most 10 people at a time';

	const invalid = emails.filter((email) => !isEmail(email));
	if (invalid.length === 1) return `${invalid[0]} is not a valid email address`;
	if (invalid.length > 1) return 'Enter valid email addresses';
};
