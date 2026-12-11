type Identity = { slug: string | null; name: string };

const getJson = async (path: string): Promise<Record<string, unknown>> => {
	const response = await fetch(`https://api.github.com${path}`, {
		headers: { accept: 'application/vnd.github+json', 'user-agent': 'repo-scan' },
		signal: AbortSignal.timeout(10_000),
	});

	if (!response.ok) {
		throw new Error(`GitHub returned ${response.status} for ${path}`);
	}

	return (await response.json()) as Record<string, unknown>;
};

const websiteDomain = (website: unknown): string | null => {
	if (typeof website !== 'string' || !website) {
		return null;
	}

	let url = website;

	if (!url.includes('://')) {
		url = `https://${url}`;
	}

	if (!URL.canParse(url)) {
		return null;
	}

	const domain = new URL(url).hostname.replace(/^www\./, '').toLowerCase();

	if (domain === 'github.com') {
		return null;
	}

	return domain;
};

/** Suggests the page slug and display name. Both can be corrected in the facts file. */
export const githubIdentity = async (repo: { owner: string; name: string }): Promise<Identity> => {
	try {
		const [owner, repository] = await Promise.all([
			getJson(`/users/${repo.owner}`),
			getJson(`/repos/${repo.owner}/${repo.name}`),
		]);

		const slug = websiteDomain(owner.blog) ?? websiteDomain(repository.homepage);

		if (typeof owner.name !== 'string' || !owner.name) {
			return { slug, name: repo.name };
		}

		return { slug, name: owner.name };
	} catch (error) {
		console.warn(`Could not read GitHub details: ${(error as Error).message}`);
		return { slug: null, name: repo.name };
	}
};
