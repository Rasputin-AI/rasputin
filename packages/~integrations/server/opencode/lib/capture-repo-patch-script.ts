export const CAPTURE_REPO_PATCH_SCRIPT = [
	'set -eu',
	'index=$(mktemp)',
	`trap 'rm -f "$index" "$index.lock"' EXIT`,
	'export GIT_INDEX_FILE="$index"',
	'git read-tree "$RASPUTIN_BASE_SHA"',
	// `git add` treats `:!.rasputin` as a named path and exits 1 if gitignore matches it.
	'git add -A',
	`git -c core.quotePath=false diff --cached --no-ext-diff --no-textconv --binary "$RASPUTIN_BASE_SHA" -- . ':!.rasputin'`,
].join('\n');
