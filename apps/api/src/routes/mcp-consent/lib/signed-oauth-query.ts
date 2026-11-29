export const signedOAuthQueryFromSearch = (search: string): string | null => {
	const params = new URLSearchParams(search);
	const signed = new Set(['sig', 'ba_param', ...params.getAll('ba_param')]);
	if (!params.get('sig') || !signed.has('client_id')) return null;

	const query = new URLSearchParams([...params].filter(([key]) => signed.has(key))).toString();
	return query.length > 0 ? query : null;
};
