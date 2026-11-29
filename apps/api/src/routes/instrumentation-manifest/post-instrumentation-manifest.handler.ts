import { gunzipSync } from 'node:zlib';
import { InstrumentationManifestVerification } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectApiKeyPlugin, res } from '@/plugins';
import type { InstrumentationManifestContent } from '~core/data-types';
import { fingerprintInstrumentationManifestUpload } from '~core/lib/instrumentation-manifest/fingerprint-instrumentation-manifest-upload';
import { instrumentationManifestSourceKey } from '~core/lib/instrumentation-manifest/instrumentation-manifest-source-key';
import { logger } from '~core/logger';
import { instrumentationManifestContentSchema } from '~db/schemas/instrumentation-manifest-schema';
import { InstrumentationManifests, ProjectIntegrations } from '~db/services';
import { incomingManifestDelta } from '~db/services/instrumentation-manifests-service/lib/incoming-manifest-delta';
import { Github } from '~integrations/server';
import { enqueueSourceVerificationRetry } from './lib/enqueue-source-verification-retry';
import { persistVerifiedManifestDelta } from './lib/persist-verified-manifest-delta';

const reqDTO = t.Object({
	release: t.String({ minLength: 1 }),
	manifest: t.Unknown(),
	fingerprint: t.String({ minLength: 1, maxLength: 64 }),
	uploadToken: t.String({ minLength: 1, maxLength: 128 }),
});

const resDTO = t.Object({
	ok: t.Literal(true),
	verification: InstrumentationManifestVerification,
});

const { guard, plugin } = projectApiKeyPlugin;
export const postInstrumentationManifestHandler = new Elysia()
	.onParse(async ({ request }) => {
		if (request.headers.get('content-encoding') !== 'gzip') return;
		const raw = Buffer.from(await request.arrayBuffer());
		return JSON.parse(gunzipSync(new Uint8Array(raw)).toString('utf8'));
	})
	.use(plugin)
	.post(
		'/',
		async ({ projectId, organizationId, res, body, contextId }) => {
			const release = body.release.trim().toLowerCase();
			if (!release) {
				return res.badRequest('release is required');
			}

			const parsed = instrumentationManifestContentSchema.safeParse(body.manifest);
			if (!parsed.success) {
				return res.badRequest('Invalid instrumentation manifest');
			}

			const fingerprint = fingerprintInstrumentationManifestUpload(parsed.data);
			const claimedFingerprint = body.fingerprint.trim().toLowerCase();
			if (claimedFingerprint !== fingerprint) {
				return res.badRequest('instrumentation manifest fingerprint does not match body');
			}

			const stored = await InstrumentationManifests.findStoredUpload({
				projectId,
				release,
				fingerprint,
			});

			if (stored) {
				await enqueueSourceVerificationRetry({
					organizationId,
					projectId,
					release,
					status: stored.status,
				});

				return res.ok({ ok: true, verification: stored });
			}

			const uploadToken = body.uploadToken.trim();

			const persistUpload = (manifest?: InstrumentationManifestContent) =>
				InstrumentationManifests.persistUpload({
					organizationId,
					projectId,
					release,
					fingerprint,
					uploadToken,
					...(manifest ? { manifest } : {}),
				});

			const existing = await InstrumentationManifests.findByKey({ projectId, release });
			// SDK aborts this POST at 5s. Repeating GitHub resolve on an already-verified
			// release is what blows that budget when Fly machines wake and all re-upload.
			if (existing?.verification?.status === 'verified') {
				const delta = incomingManifestDelta(existing, parsed.data);

				const persisted = await persistUpload(
					delta.addsEntries
						? {
								...parsed.data,
								verification: existing.verification,
							}
						: undefined,
				);

				if (!persisted) {
					return res.conflict('upload reservation is not valid');
				}

				if (delta.hasNewSources) {
					void persistVerifiedManifestDelta({
						organizationId,
						projectId,
						release,
						incoming: parsed.data,
						resolveGithub: delta.hasNewSources,
						contextId,
					}).catch((error) => {
						logger.error('Failed to persist instrumentation manifest delta', contextId, {
							error,
						});
					});
				}

				return res.ok({ ok: true, verification: existing.verification });
			}

			const github = await ProjectIntegrations.getGithubWriteContext(
				projectId,
				organizationId,
				contextId,
			);

			const resolved = github
				? await Github.resolveManifestSources({
						manifest: parsed.data,
						repoFullName: github.repoFullName,
						release,
						client: Github.forInstallation(github.installationId),
					})
				: (() => {
						const unresolved = [
							...new Map(
								parsed.data.sources.map((source) => [
									instrumentationManifestSourceKey(source),
									source,
								]),
							).values(),
						].map((source) => ({
							...(source.packageName ? { packageName: source.packageName } : {}),
							packageRelativePath: source.packageRelativePath,
							reason: 'github_unavailable' as const,
						}));
						const verification = {
							status: 'unavailable' as const,
							verified: 0,
							unresolved,
							packages: [],
						};
						return {
							manifest: { ...parsed.data, verification },
							verification,
						};
					})();

			const persisted = await persistUpload(resolved.manifest);
			if (!persisted) {
				return res.conflict('upload reservation is not valid');
			}

			await enqueueSourceVerificationRetry({
				organizationId,
				projectId,
				release,
				status: resolved.verification.status,
			});

			return res.ok({ ok: true, verification: resolved.verification });
		},
		{ ...guard, body: reqDTO, response: res(resDTO) },
	);
