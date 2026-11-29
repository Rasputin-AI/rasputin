<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { syncPostHogUser } from '$lib/shared/analytics/sync-posthog-user';
	import { JsonLdHead } from '$lib/shared/seo';
	import { canonicalPageUrl } from '$lib/shared/seo/canonical-page-url';
	import { user } from '$lib/shared/stores';
	import { Head, Modals, Toaster } from '~ui/lib/components';
	import type { LayoutData } from './$types';
	import { getWebPageHead } from './get-web-page-head';

	interface Props {
		children: Snippet;
		data: LayoutData;
	}

	let { children, data }: Props = $props();

	const routeHead = $derived(getWebPageHead(page.url.pathname));

	// Sync before children render so subscribers match server load data immediately.
	// svelte-ignore state_referenced_locally
	user.initialize(data.user ?? null);

	$effect(() => {
		user.initialize(data.user ?? null);
	});

	$effect(() => {
		return user.subscribe((currentUser) => {
			syncPostHogUser(currentUser);
		});
	});
</script>

{#if routeHead}
	<Head
		title={routeHead.title}
		description={routeHead.description}
		canonical={canonicalPageUrl(page.url.origin, page.url.pathname)}
	/>
{/if}

<JsonLdHead />
<Toaster />
<Modals />
<ModeWatcher disableTransitions />

<svelte:head>
	<link rel="icon" href="/logos/rasputin-logo-transparent-bg-v1.png" type="image/png" />
</svelte:head>
{@render children()}
