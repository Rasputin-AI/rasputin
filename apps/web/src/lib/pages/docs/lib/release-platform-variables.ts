export const platformReleaseVariables = [
	['Vercel', 'VERCEL_GIT_COMMIT_SHA'],
	['Railway', 'RAILWAY_GIT_COMMIT_SHA'],
	['Render', 'RENDER_GIT_COMMIT'],
	['Netlify', 'COMMIT_REF'],
	['Cloudflare Pages', 'CF_PAGES_COMMIT_SHA'],
	['Heroku', 'HEROKU_SLUG_COMMIT'],
	['Generic variables', 'GIT_COMMIT, COMMIT_SHA, or GIT_SHA'],
] as const;

export const platformReleaseExample = `RasputinInit({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  environment: 'production',
  release: process.env.VERCEL_GIT_COMMIT_SHA!,
});`;
