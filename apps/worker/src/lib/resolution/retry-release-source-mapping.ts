import { RETRY_RELEASE_SOURCE_MAPPING_DELAYS_MS, TABLES } from '~core/constants';
import { sourceVerificationNeedsRetry } from '~core/lib/instrumentation-manifest/source-verification-needs-retry';
import { logger } from '~core/logger';
import { db } from '~db';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';
import { enqueueRetryReleaseSourceMapping, type RetryReleaseSourceMappingJobData } from '~queues';

const stillNeedsHeal = async (data: RetryReleaseSourceMappingJobData): Promise<boolean> => {
	const row = await db
		.selectFrom(TABLES.InstrumentationManifest)
		.select('verification_status')
		.where('project_id', '=', data.projectId)
		.where('release', '=', data.release)
		.executeTakeFirst();

	return sourceVerificationNeedsRetry(row?.verification_status);
};

const scheduleNext = async (
	data: RetryReleaseSourceMappingJobData,
	contextId: string,
): Promise<void> => {
	const next = { ...data, attempt: data.attempt + 1 };
	if (RETRY_RELEASE_SOURCE_MAPPING_DELAYS_MS[next.attempt] === undefined) {
		logger.warning('Release source mapping retry budget exhausted', contextId, {
			kind: data.kind,
			projectId: data.projectId,
			release: data.release,
			attempt: data.attempt,
		});
		return;
	}

	await enqueueRetryReleaseSourceMapping(next);
};

const healManifest = async (
	data: RetryReleaseSourceMappingJobData,
	repoFullName: string,
	client: Github,
): Promise<boolean> => {
	const manifest = await InstrumentationManifests.findByKey({
		projectId: data.projectId,
		release: data.release,
	});
	if (!manifest || !sourceVerificationNeedsRetry(manifest.verification?.status)) {
		return true;
	}

	const resolved = await Github.resolveManifestSources({
		manifest,
		repoFullName,
		release: data.release,
		client,
	});
	await InstrumentationManifests.mergeUpsert({
		organizationId: data.organizationId,
		projectId: data.projectId,
		release: data.release,
		manifest: resolved.manifest,
	});
	return !sourceVerificationNeedsRetry(resolved.verification.status);
};

export const retryReleaseSourceMapping = async (
	data: RetryReleaseSourceMappingJobData,
	contextId: string,
): Promise<void> => {
	if (!(await stillNeedsHeal(data))) return;

	const github = await ProjectIntegrations.getGithubWriteContext(
		data.projectId,
		data.organizationId,
		contextId,
	);

	if (!github) {
		await scheduleNext(data, contextId);
		return;
	}

	const client = Github.forInstallation(github.installationId);
	const lookup = await client.hasCommit(github.repoFullName, data.release);
	if ('error' in lookup || !lookup.exists) {
		await scheduleNext(data, contextId);
		return;
	}

	const healed = await healManifest(data, github.repoFullName, client);
	if (!healed) {
		await scheduleNext(data, contextId);
		return;
	}

	logger.info('Healed release source mapping', contextId, {
		kind: data.kind,
		projectId: data.projectId,
		release: data.release,
		attempt: data.attempt,
	});
};
