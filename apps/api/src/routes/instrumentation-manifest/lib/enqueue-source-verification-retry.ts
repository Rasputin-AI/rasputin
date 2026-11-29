import { sourceVerificationNeedsRetry } from '~core/lib/instrumentation-manifest/source-verification-needs-retry';
import { enqueueRetryReleaseSourceMapping } from '~queues';

export const enqueueSourceVerificationRetry = async (input: {
	organizationId: string;
	projectId: string;
	release: string;
	status: string | null | undefined;
}): Promise<void> => {
	if (!sourceVerificationNeedsRetry(input.status)) return;

	await enqueueRetryReleaseSourceMapping({
		kind: 'instrumentation_manifest',
		organizationId: input.organizationId,
		projectId: input.projectId,
		release: input.release,
		attempt: 0,
	});
};
