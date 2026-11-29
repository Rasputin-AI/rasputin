export type ErrorGroupSourceFile = {
	path: string;
	release: string;
	lines: string[];
};

export type ErrorGroupSourceFileSchema = {
	file: ErrorGroupSourceFile | null;
	reason: string | null;
	release: string | null;
	candidates: string[];
};
