export type ReplaySourceEmptyState = {
	title: string;
	sub: string;
	path: string | null;
};

type FormatReplaySourceEmptyInput = {
	activePath: string | null;
	lines: string[] | null;
	loading: boolean;
	reason: string | null;
};

const copy = (title: string, sub: string, path: string | null = null): ReplaySourceEmptyState => ({
	title,
	sub,
	path,
});

export const formatReplaySourceEmptyState = (
	input: FormatReplaySourceEmptyInput,
): ReplaySourceEmptyState | null => {
	if (input.lines) return null;
	if (input.loading) return copy('Loading source…', '');
	if (!input.activePath) {
		return copy(
			'No source location was recorded for this function.',
			'This is often an external or library call. Its arguments and result are still on the right.',
		);
	}

	const path = input.activePath;
	if (input.reason === 'github_not_configured') {
		return copy(
			'Connect a source provider to see the code that ran.',
			'Runtime state for this execution is available on the right without it.',
			path,
		);
	}
	if (input.reason === 'source_github_unavailable' || input.reason === 'github_transient_error') {
		return copy(
			'Source is temporarily unavailable.',
			'The connected source provider could not be reached.',
			path,
		);
	}
	if (input.reason === 'release_missing') {
		return copy(
			"We recorded this execution, but couldn't load this source file.",
			'This recording has no release SHA, so it cannot be mapped to a Git commit.',
			path,
		);
	}
	if (input.reason === 'source_commit_not_found') {
		return copy(
			"We recorded this execution, but couldn't load this source file.",
			'This Git commit is not in the connected repository. Push the release SHA, then source can be mapped.',
			path,
		);
	}
	if (input.reason === 'source_ambiguous') {
		return copy(
			"We recorded this execution, but couldn't load this source file.",
			'The repository path for this file is ambiguous at this release.',
			path,
		);
	}
	if (input.reason === 'source_invalid_mapping') {
		return copy(
			"We recorded this execution, but couldn't map it to source.",
			'The source root for this release could not be resolved.',
			path,
		);
	}
	if (
		input.reason === 'source_not_found' ||
		input.reason === 'file_not_found' ||
		input.reason === 'cached_miss' ||
		input.reason === 'not_found'
	) {
		return copy(
			"We recorded this execution, but couldn't load this source file.",
			'The file was not found at the release where this execution ran.',
			path,
		);
	}
	if (!input.reason) return copy('Select a recorded call to see source.', '', path);
	return copy(
		"We recorded this execution, but couldn't load the source.",
		'The source request failed unexpectedly.',
		path,
	);
};
