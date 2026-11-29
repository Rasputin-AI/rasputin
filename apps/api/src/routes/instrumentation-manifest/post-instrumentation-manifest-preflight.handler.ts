import { InstrumentationManifestVerification } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectApiKeyPlugin, res } from '@/plugins';
import { INSTRUMENTATION_MANIFEST_UPLOAD_RETRY_AFTER_MS } from '~core/constants';
import { isInstrumentationManifestUploadFingerprint } from '~core/lib/instrumentation-manifest/fingerprint-instrumentation-manifest-upload';
import { InstrumentationManifests } from '~db/services';
import { enqueueSourceVerificationRetry } from './lib/enqueue-source-verification-retry';

const reqDTO = t.Object({
	release: t.String({ minLength: 1 }),
	fingerprint: t.String({ minLength: 64, maxLength: 64 }),
});

const resDTO = t.Object({
	outcome: t.Union([t.Literal('stored'), t.Literal('upload'), t.Literal('in_progress')]),
	verification: t.Optional(InstrumentationManifestVerification),
	uploadToken: t.Optional(t.String()),
	retryAfterMs: t.Optional(t.Number()),
});

const { guard, plugin } = projectApiKeyPlugin;
export const postInstrumentationManifestPreflightHandler = new Elysia().use(plugin).post(
	'/preflight',
	async ({ projectId, organizationId, res, body }) => {
		const release = body.release.trim().toLowerCase();
		if (!release) return res.badRequest('release is required');

		const fingerprint = body.fingerprint.trim().toLowerCase();
		if (!isInstrumentationManifestUploadFingerprint(fingerprint)) {
			return res.badRequest('Invalid instrumentation manifest fingerprint');
		}

		const uploadToken = await InstrumentationManifests.acquireUploadReservation({
			organizationId,
			projectId,
			release,
			fingerprint,
		});
		if (uploadToken) return res.ok({ outcome: 'upload' as const, uploadToken });

		const verification = await InstrumentationManifests.findStoredUpload({
			projectId,
			release,
			fingerprint,
		});

		if (verification) {
			await enqueueSourceVerificationRetry({
				organizationId,
				projectId,
				release,
				status: verification.status,
			});

			return res.ok({ outcome: 'stored' as const, verification });
		}

		return res.ok({
			outcome: 'in_progress' as const,
			retryAfterMs: INSTRUMENTATION_MANIFEST_UPLOAD_RETRY_AFTER_MS,
		});
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
