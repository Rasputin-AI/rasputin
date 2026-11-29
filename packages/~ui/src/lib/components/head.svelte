<script lang="ts">
	import { page } from '$app/state';

	type Props = {
		title?: string;
		description?: string;
		type?: 'website' | 'article';
		publishedTime?: string;
		modifiedTime?: string;
		author?: string;
		canonical?: string;
	};

	let {
		title,
		description,
		type = 'website',
		publishedTime,
		modifiedTime,
		author,
		canonical,
	}: Props = $props();

	const pageOrigin = $derived(page.url.origin);
	const canonicalHref = $derived(canonical ?? `${pageOrigin}${page.url.pathname}`);
	const image = $derived(`${pageOrigin}/ogimage/rasputin-og-image.jpg`);
	const siteBrand = 'Rasputin';
	const documentTitle = $derived(title ? `${title} | ${siteBrand}` : siteBrand);
	const pageTitle = $derived(title ?? siteBrand);
</script>

<svelte:head>
	<title>{documentTitle}</title>
	{#if description}
		<meta name="description" content={description} />
	{/if}
	<link rel="canonical" href={canonicalHref} />
	<meta property="og:title" content={pageTitle} />
	<meta name="twitter:title" content={pageTitle} />
	{#if description}
		<meta property="og:description" content={description} />
		<meta name="twitter:description" content={description} />
	{/if}
	<meta property="og:site_name" content={siteBrand} />
	<meta property="og:image" content={image} />
	<meta name="twitter:image" content={image} />
	<meta property="og:url" content={canonicalHref} />
	<meta property="og:type" content={type} />
	{#if type === 'article'}
		{#if publishedTime}
			<meta property="article:published_time" content={publishedTime} />
		{/if}
		{#if modifiedTime}
			<meta property="article:modified_time" content={modifiedTime} />
		{/if}
		{#if author}
			<meta property="article:author" content={author} />
		{/if}
	{/if}
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
