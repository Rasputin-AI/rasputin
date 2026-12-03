import { Elysia, t } from 'elysia';
import { compressAndConvertImage } from '@/lib';
import { organizationPlugin, res } from '@/plugins';
import { NEON_BUCKETS, TABLES } from '~core/constants';
import { db } from '~db';
import { NeonObjectStorage } from '~integrations/server';

const MAX_LOGO_UPLOAD_BYTES = 10 * 1024 * 1024;

const reqDTO = t.Object({
	logo: t.File({ maxSize: MAX_LOGO_UPLOAD_BYTES }),
});

const resDTO = t.Object({ logo: t.String() });

const { guard, plugin } = organizationPlugin;
export const postOrganizationLogoHandler = new Elysia().use(plugin).post(
	'/logo',
	async ({ organizationId, body, res, contextId }) => {
		const compressed = await compressAndConvertImage(
			await body.logo.arrayBuffer(),
			body.logo.name,
			contextId,
			body.logo.type,
		);

		const { url: logo } = await NeonObjectStorage.upload({
			bucket: NEON_BUCKETS.PublicAssets,
			key: `organizations/logos/${organizationId}/logo.${compressed.extension}`,
			body: compressed.buffer,
			contentType: compressed.mimeType,
		});

		await db
			.updateTable(TABLES.Organization)
			.set({ logo })
			.where('id', '=', organizationId)
			.execute();

		return res.ok({ logo });
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
