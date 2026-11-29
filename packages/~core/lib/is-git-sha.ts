export const isGitSha = (value: string): boolean =>
	/^[0-9a-f]{7,40}$/i.test(value.trim().toLowerCase());
