export const hasSignedOAuthQuery = (search: string | URL): boolean => {
	const params = search instanceof URL ? search.searchParams : new URLSearchParams(search);
	return params.has('sig') && params.has('client_id');
};
