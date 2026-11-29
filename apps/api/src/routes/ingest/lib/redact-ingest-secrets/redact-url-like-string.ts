import { RASPUTIN_REDACTED } from '~core/constants';
import { compactKey, keyIsRedacted } from './sensitive-captured-key';

const URL_LIKE_PROPERTY_NAMES = new Set([
	'url',
	'href',
	'originalurl',
	'path',
	'pathname',
	'search',
	'query',
	'requesturl',
	'requesturi',
	'location',
	'referer',
	'referrer',
	'uri',
	'connectionuri',
	'connectionurl',
	'databaseuri',
	'databaseurl',
	'mongouri',
	'mongourl',
	'redisuri',
	'redisurl',
	'postgresuri',
	'postgresurl',
]);

export const propertyNameLooksLikeUrl = (key: string): boolean =>
	URL_LIKE_PROPERTY_NAMES.has(compactKey(key));

const looksLikeBareQueryString = (text: string): boolean => {
	if (!text.includes('=') || /\s/.test(text)) return false;
	if (/^[a-z][a-z0-9+.-]*:/i.test(text) || text.startsWith('/')) return false;
	return /^[^\s=]+=[^\s]*(&[^\s=]+=[^\s]*)*$/.test(text);
};

const redactSensitiveQuery = (text: string, extra: ReadonlySet<string>): string => {
	const queryAt = text.indexOf('?');
	let prefix = '';
	let query = '';
	let suffix = '';
	if (queryAt >= 0) {
		if (queryAt === text.length - 1) return text;
		const hashAt = text.indexOf('#', queryAt + 1);
		prefix = text.slice(0, queryAt + 1);
		query = hashAt < 0 ? text.slice(queryAt + 1) : text.slice(queryAt + 1, hashAt);
		suffix = hashAt < 0 ? '' : text.slice(hashAt);
	} else if (looksLikeBareQueryString(text)) {
		query = text;
	} else {
		return text;
	}
	if (!query.includes('=')) return text;
	let changed = false;
	const next = query.split('&').map((part) => {
		const equals = part.indexOf('=');
		const rawKey = equals < 0 ? part : part.slice(0, equals);
		if (!rawKey) return part;
		let decoded = rawKey;
		try {
			decoded = decodeURIComponent(rawKey.replace(/\+/g, ' '));
		} catch {
			decoded = rawKey;
		}
		if (!keyIsRedacted(decoded, extra) && !keyIsRedacted(rawKey, extra)) return part;
		changed = true;
		return `${rawKey}=${RASPUTIN_REDACTED}`;
	});
	if (!changed) return text;
	return `${prefix}${next.join('&')}${suffix}`;
};

const redactUrlUserinfo = (text: string): string => {
	const schemeEnd = text.indexOf('://');
	if (schemeEnd <= 0) return text;
	const rest = text.slice(schemeEnd + 3);
	let authorityEnd = rest.length;
	for (const marker of ['/', '?', '#']) {
		const at = rest.indexOf(marker);
		if (at >= 0 && at < authorityEnd) authorityEnd = at;
	}
	const authority = rest.slice(0, authorityEnd);
	const userinfoEnd = authority.lastIndexOf('@');
	if (userinfoEnd < 0) return text;
	return `${text.slice(0, schemeEnd + 3)}${RASPUTIN_REDACTED}@${authority.slice(userinfoEnd + 1)}${rest.slice(authorityEnd)}`;
};

export const redactUrlLikeString = (text: string, extra: ReadonlySet<string>): string =>
	redactSensitiveQuery(redactUrlUserinfo(text), extra);
