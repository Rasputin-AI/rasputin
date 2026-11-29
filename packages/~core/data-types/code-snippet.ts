export type CodeSnippet = {
	path: string;
	release: string;
	target_line: number;
	start_line: number;
	end_line: number;
	lines: string[];
};

export type CodeSnippetResult = {
	snippet: CodeSnippet | null;
	reason: string | null;
};
