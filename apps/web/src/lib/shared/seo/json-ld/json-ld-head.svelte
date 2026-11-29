<script lang="ts">
	import { page } from '$app/state';
	import { lookupStaticPage } from '$lib/shared/seo/lookup-static-page';
	import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
	import { RASPUTIN_GITHUB_REPO_URL, RASPUTIN_PRODUCT_KEYWORDS_META } from '$lib/shared/site';
	import { serializePageJsonLdScript } from './page-json-ld';

	const pathname = $derived(publicPagePathname(page.url.pathname));
	const post = $derived(page.data.post);
	const jsonLdScript = $derived(serializePageJsonLdScript(pathname, page.url.origin, post));
	const showKeywords = $derived(lookupStaticPage(pathname)?.head.jsonLd === 'home');
</script>

<svelte:head>
	<link rel="me" href={RASPUTIN_GITHUB_REPO_URL} />
	{#if showKeywords}
		<meta name="keywords" content={RASPUTIN_PRODUCT_KEYWORDS_META} />
	{/if}
	{#if jsonLdScript}
		{@html jsonLdScript}
	{/if}
</svelte:head>
