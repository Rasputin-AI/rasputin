import { z } from 'zod';
import { repoScanReportSchema } from '../../packages/~db/schemas/repo-scan-schema';

/** The report's facts, before the tool adds verdicts, setup and function counts. */
const appFactsSchema = repoScanReportSchema.shape.apps.element
	.omit({ verdict: true, findings: true, setup: true, functions: true })
	.extend({ caveats: z.array(z.string().min(1)) });

export const factsSchema = repoScanReportSchema
	.pick({ monorepo: true, packageManager: true })
	.extend({
		repository: z.string(),
		commit_sha: z.string(),
		slug: z.string().nullable(),
		name: z.string().min(1),
		apps: z.array(appFactsSchema),
		/** Starting points for whoever completes the facts. Not saved. */
		hints: z.object({ dockerfiles: z.array(z.string()) }),
	});

export type AppFacts = z.infer<typeof appFactsSchema>;
export type Facts = z.infer<typeof factsSchema>;
