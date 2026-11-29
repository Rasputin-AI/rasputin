import { error, type Handle } from '@sveltejs/kit';
import { getPublishedBlogPost } from '$lib/pages/blog/lib/load-blog-posts.server';
import { negotiateMarkdownAccept } from '$lib/shared/markdown-negotiation/negotiate-markdown-accept';
import { isPublicSitePathname } from '$lib/shared/site';
import { injectPublicOriginsHtml } from '~core/origin/public-origins-config';
import env from '~env';

// import { rasputinServerHooks } from '@rasputin-ai/sveltekit';
// import { node } from '@rasputin-ai/sveltekit/runtime/node';
// import { building } from '$app/environment';
// import env from '~env';

// const server = node({
// 	dsn: 'https://rdn_uJuiZOaxpzz8yNJTBR7t-p2E2KJX5Yw00TAPvSayGQA@api.rasputinai.dev/adcc5db3-0f3d-4b89-b503-e9ebf1be78a4',
// 	projectApiKey: (await env.rasputinProjects.RASPUTIN_PROJECT_API_SVELTEKIT_KEY) as string,
// 	release: process.env.RASPUTIN_RELEASE!,
// 	environment: env.ENVIRONMENT === 'prod' ? 'production' : 'local',
// 	enabled: ['prod'].includes(env.ENVIRONMENT),
// 	executionRecorder: {
// 		sessions: false,
// 		adaptive: {
// 			enabled: true,
// 		},
// 	},
// });

// const rasputin = rasputinServerHooks({
// 	server,
// 	building,
// });

// export const init = rasputin.init;
// export const handle = rasputin.handle;
// export const handleError = rasputin.handleError;

export const handle: Handle = ({ event, resolve }) => {
	if (env.deploymentMode === 'self-hosted' && isPublicSitePathname(event.url.pathname)) {
		error(404, 'Not Found');
	}

	return negotiateMarkdownAccept({
		accept: event.request.headers.get('accept'),
		cookie: event.request.headers.get('cookie'),
		pathname: event.url.pathname,
		publishedBlogPost: getPublishedBlogPost,
		resolve: () =>
			resolve(event, {
				transformPageChunk: ({ html }) =>
					injectPublicOriginsHtml(html, {
						apiOrigin: env.origins.api,
						webOrigin: env.origins.web,
						features: env.publicFeatures,
					}),
			}),
		loadHtmlPage: (htmlPath) => {
			const htmlUrl = new URL(event.url);
			htmlUrl.pathname = htmlPath;
			return event.fetch(htmlUrl, { headers: { accept: 'text/html' } });
		},
	});
};
