/**
 * Matching semantics lockstep with the SDK's former capture-time policy:
 * case/separator folding, trailing digits, default exact names, and default suffixes.
 * Custom keys match raw, compacted, or digit-stripped compacted forms — not suffixes.
 */

const DEFAULT_SENSITIVE_PROPERTY_NAMES: readonly string[] = [
	'password',
	'passwd',
	'pwd',
	'passphrase',
	'cookie',
	'cookies',
	'signedcookies',
	'setcookie',
	'secret',
	'secrets',
	'clientsecret',
	'authorization',
	'proxyauthorization',
	'bearer',
];

const DEFAULT_SENSITIVE_PROPERTY_NAME_SET = new Set(DEFAULT_SENSITIVE_PROPERTY_NAMES);

const SENSITIVE_SUFFIXES = [
	'password',
	'passwd',
	'passphrase',
	'pwd',
	'cookie',
	'cookies',
] as const;

const EMPTY_EXTRA: ReadonlySet<string> = new Set();

export const compactKey = (key: string): string => {
	let compacted = '';
	for (let index = 0; index < key.length; index++) {
		const code = key.charCodeAt(index);
		if (code === 45 || code === 46 || code === 95) continue;
		compacted += code >= 65 && code <= 90 ? String.fromCharCode(code + 32) : key[index];
	}
	return compacted;
};

const stripTrailingDigits = (value: string): string => {
	let end = value.length;
	while (end > 0) {
		const code = value.charCodeAt(end - 1);
		if (code < 48 || code > 57) break;
		end--;
	}
	return end === 0 ? value : value.slice(0, end);
};

const normalizeKey = (key: string): string => stripTrailingDigits(compactKey(key));

export const propertyNameIsSensitive = (key: string): boolean => {
	const compacted = compactKey(key);
	const compactForms = [compacted, stripTrailingDigits(compacted)].filter(
		(value, index, values) => value.length > 0 && values.indexOf(value) === index,
	);
	for (const form of compactForms) {
		if (DEFAULT_SENSITIVE_PROPERTY_NAME_SET.has(form)) return true;
		for (const suffix of SENSITIVE_SUFFIXES) {
			if (form.endsWith(suffix)) return true;
		}
	}
	return false;
};

export const compileRedactKeys = (extra: readonly string[] | undefined): ReadonlySet<string> => {
	if (!extra?.length) return EMPTY_EXTRA;
	return new Set(extra.map(normalizeKey).filter((key) => key.length > 0));
};

export const keyIsRedacted = (key: string, extra: ReadonlySet<string>): boolean => {
	if (propertyNameIsSensitive(key)) return true;
	if (extra.size === 0) return false;
	if (extra.has(key)) return true;
	const compacted = compactKey(key);
	if (extra.has(compacted)) return true;
	return extra.has(stripTrailingDigits(compacted));
};
