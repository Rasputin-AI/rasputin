export class UnknownToolkitError extends Error {
	constructor(slug: string) {
		super(`Unknown toolkit: ${slug}`);
		this.name = 'UnknownToolkitError';
	}
}
