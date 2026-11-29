// NUL cannot appear in package names or paths, so it is a safe field separator.
export const instrumentationManifestSourceKey = (source: {
	packageName?: string | null;
	packageRelativePath?: string | null;
}): string => `${source.packageName ?? ''}\0${source.packageRelativePath ?? ''}`;
