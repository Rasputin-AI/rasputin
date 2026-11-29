import { WEB_ORIGIN } from '~core/origin';

type RedirectContext = {
	status?: number | string;
	headers: Record<string, string | number>;
};

export const buildWebUrl = (path: string, params: Record<string, string> = {}) => {
	const url = new URL(path, WEB_ORIGIN);
	for (const [key, value] of Object.entries(params)) {
		url.searchParams.set(key, value);
	}
	return url.toString();
};

export const redirectToWeb = (
	set: RedirectContext,
	path: string,
	params: Record<string, string>,
) => {
	set.status = 302;
	set.headers.Location = buildWebUrl(path, params);
};
