export const quotePosixShell = (value: string): string => {
	return `'${value.replaceAll("'", `'\\''`)}'`;
};
