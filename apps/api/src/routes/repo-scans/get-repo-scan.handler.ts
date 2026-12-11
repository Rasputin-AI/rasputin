import { RepoScanPage } from '@schemas';
import { Elysia, t } from 'elysia';
import { res } from '@/plugins';
import { resPlugin } from '@/plugins/res.plugin';
import { RepoScans } from '~db/services';
import env from '~env';

const reqParamsDTO = t.Object({
	slug: t.String(),
});

export const getRepoScanHandler = new Elysia().use(resPlugin).get(
	'/:slug',
	async ({ params, res }) => {
		const scan = await RepoScans.findPage(params.slug);
		const visible = scan && (scan.published_at || env.ENVIRONMENT === 'dev');

		if (!visible) {
			return res.notFound('Scan not found');
		}

		return res.ok(scan);
	},
	{ params: reqParamsDTO, response: res(RepoScanPage) },
);
