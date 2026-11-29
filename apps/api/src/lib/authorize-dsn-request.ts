type CredentialAuthorization = { ok: true } | { ok: false; status: 401 | 403; message: string };

const isIngestPath = (pathname: string): boolean => {
	return pathname === '/ingest' || pathname.startsWith('/ingest/');
};

const isOriginAllowed = (allowedOrigins: string[], origin: string | null): boolean => {
	if (!origin) return true;
	if (allowedOrigins.length === 0) return true;
	return allowedOrigins.includes(origin);
};

export const authorizeDsnRequest = (input: {
	pathname: string;
	origin: string | null;
	allowedOrigins: string[];
}): CredentialAuthorization => {
	if (!isIngestPath(input.pathname)) {
		return { ok: false, status: 403, message: 'DSN can only call /ingest' };
	}

	if (!isOriginAllowed(input.allowedOrigins, input.origin)) {
		return { ok: false, status: 403, message: 'Origin is not allowed for this project' };
	}

	return { ok: true };
};
