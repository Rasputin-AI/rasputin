export type CodeSnippetKey = {
	projectId: string;
	release: string;
	path: string;
	targetLine: number;
};

export type CodeSnippetRow = {
	id: string;
	organization_id: string;
	project_id: string;
	release: string;
	path: string;
	target_line: number;
	start_line: number;
	end_line: number;
	content: string | null;
	fetched_at: Date;
	expires_at: Date;
	created_at: Date;
};

export type UpsertMissInput = CodeSnippetKey & {
	organizationId: string;
	now?: Date;
};

export type UpsertHitInput = CodeSnippetKey & {
	organizationId: string;
	startLine: number;
	endLine: number;
	content: string;
	now?: Date;
};
