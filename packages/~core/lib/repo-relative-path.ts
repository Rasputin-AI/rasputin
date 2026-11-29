import { normalizeStackFrameFilenamePath } from './normalize-stack-frame-filename-path';

const ROOT_MARKERS = ['/src/', '/app/', '/lib/', '/dist/', '/packages/', '/apps/'];

const CONTENT_HASH = /[.-][a-f0-9]{8,}(?=\.[a-z]+$)/i;

/** Repo-relative path for stack frames and diff matching — same rules as fingerprinting. */
export const repoRelativePath = (raw: string | null | undefined): string => {
	const path = normalizeStackFrameFilenamePath(raw);
	if (!path) return '';

	for (const marker of ROOT_MARKERS) {
		const index = path.lastIndexOf(marker);
		if (index !== -1) return path.slice(index + 1);
	}

	return path.split('/').pop() ?? path;
};

/** Path key used when matching diff files to stack frames. */
export const repoRelativePathForMatch = (raw: string | null | undefined): string => {
	return repoRelativePath(raw).replace(CONTENT_HASH, '');
};
