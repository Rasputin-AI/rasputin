export type SourceFileKey = {
	projectId: string;
	release: string;
	path: string;
};

export type SourceFileRow = {
	id: string;
	organization_id: string;
	project_id: string;
	release: string;
	path: string;
	content: string | null;
	fetched_at: Date;
	expires_at: Date;
	created_at: Date;
};

export type UpsertSourceFileMissInput = SourceFileKey & {
	organizationId: string;
	now?: Date;
};

export type UpsertSourceFileHitInput = SourceFileKey & {
	organizationId: string;
	content: string;
	now?: Date;
};
