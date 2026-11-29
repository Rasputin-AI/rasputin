import type { BillingBlockCode } from '~core/constants';
import type { ProjectSchema } from '~db/schemas';

export type FetchProjectsResponse = {
	projects: ProjectSchema[];
	errorMessage?: string;
	success: boolean;
};

export type CreateProjectResponse = {
	project: ProjectSchema | null;
	api_key: string | null;
	dsn: string | null;
	errorMessage?: string;
	billingCode?: BillingBlockCode;
	success: boolean;
};

export type DeleteProjectResponse = {
	success: boolean;
	errorMessage?: string;
};
