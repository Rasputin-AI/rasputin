import type { Environment } from '~db/schemas/schema-primitives';

export type ProjectLatestDeploy = {
	id: string;
	release: string;
	environment: Environment;
	first_seen_at: Date;
};

export type ProjectContext = {
	github_repo_full_name: string | null;
	latest_deploys: ProjectLatestDeploy[];
};
