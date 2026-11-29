import { isEmail, isNotEmpty } from '~utils/form-validators';

const msg = {
	required: 'Required',
	email: 'Enter a valid email address',
	minPassword: 'Password must be at least 8 characters',
} as const;

export type AuthFieldErrors = Partial<{
	email: string;
	password: string;
	name: string;
}>;

export function validateSignIn(email: string, password: string): AuthFieldErrors {
	const errors: AuthFieldErrors = {};
	const e = email.trim();

	if (!isNotEmpty(e)) errors.email = msg.required;
	else if (!isEmail(e)) errors.email = msg.email;

	if (!isNotEmpty(password)) errors.password = msg.required;

	return errors;
}

export function validateSignUp(name: string, email: string, password: string): AuthFieldErrors {
	const errors = validateSignIn(email, password);
	if (!isNotEmpty(name.trim())) errors.name = msg.required;
	if (password.length > 0 && password.length < 8) errors.password = msg.minPassword;
	return errors;
}

export function hasErrors(errors: AuthFieldErrors): boolean {
	return Object.values(errors).some(Boolean);
}
