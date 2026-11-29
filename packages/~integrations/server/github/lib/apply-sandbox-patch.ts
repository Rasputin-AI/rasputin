import { applyPatch, parsePatch } from 'diff';

type SandboxPatchFile = {
	path: string;
	content: string | null;
};

const stripGitPath = (path: string | undefined): string | null => {
	if (!path) return null;
	const trimmed = path.replace(/^"|"$/g, '').trim();
	if (!trimmed || trimmed === '/dev/null') return null;
	if (trimmed.startsWith('a/') || trimmed.startsWith('b/')) return trimmed.slice(2);
	return trimmed;
};

export const applySandboxPatch = async (
	patch: string,
	readOriginal: (path: string) => Promise<string | null>,
): Promise<SandboxPatchFile[] | { error: string }> => {
	if (!patch.trim()) {
		return { error: 'The sandbox patch is empty or could not be parsed.' };
	}

	if (/^GIT binary patch$/m.test(patch) || /^Binary files /m.test(patch)) {
		return { error: 'The sandbox patch includes binary files that cannot be applied.' };
	}

	let parsed: ReturnType<typeof parsePatch>;
	try {
		parsed = parsePatch(patch);
	} catch (error) {
		return {
			error: error instanceof Error ? error.message : 'The sandbox patch could not be parsed.',
		};
	}

	if (parsed.length === 0) {
		return { error: 'The sandbox patch is empty or could not be parsed.' };
	}

	const files: SandboxPatchFile[] = [];

	for (const file of parsed) {
		const oldPath = stripGitPath(file.oldFileName);
		const newPath = stripGitPath(file.newFileName);
		const path = newPath ?? oldPath;
		if (!path) {
			return { error: 'The sandbox patch includes a file without a path.' };
		}

		if (newPath === null) {
			files.push({ path, content: null });
			continue;
		}

		const original = await readOriginal(oldPath ?? path);
		if (original === null) {
			return { error: `Could not read ${oldPath ?? path} at the investigation base commit.` };
		}

		const next = applyPatch(original, file);
		if (next === false) {
			return { error: `The sandbox patch could not be applied to ${path}.` };
		}

		if (oldPath && oldPath !== path) {
			files.push({ path: oldPath, content: null });
		}

		files.push({ path, content: next });
	}

	return files;
};
