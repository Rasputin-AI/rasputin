import { isNotEmpty } from '~utils/form-validators';

const msg = {
	required: 'Required',
	passwordMin: 'Password must be at least 8 characters',
} as const;

type InviteAuthFieldErrors = Partial<{
	name: string;
	password: string;
}>;

export const validateInviteSignUp = (name: string, password: string): InviteAuthFieldErrors => {
	const errors: InviteAuthFieldErrors = {};

	if (!isNotEmpty(name.trim())) errors.name = msg.required;
	if (!isNotEmpty(password)) errors.password = msg.required;
	else if (password.length < 8) errors.password = msg.passwordMin;

	return errors;
};

export const hasInviteAuthErrors = (errors: InviteAuthFieldErrors): boolean => {
	return Object.values(errors).some(Boolean);
};
