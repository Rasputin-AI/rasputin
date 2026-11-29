<script lang="ts">
	import { page } from '$app/state';
	import { CheckSvg, CopySvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { loadPageMarkdown } from './load-page-markdown';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();

	let status = $state<'idle' | 'copying' | 'copied' | 'failed'>('idle');
	let resetTimeout: number | undefined;

	const currentPathname = $derived(page.url.pathname);

	const label = $derived(
		status === 'copied'
			? 'Copied'
			: status === 'failed'
				? "Couldn't copy"
				: status === 'copying'
					? 'Copying...'
					: 'Copy as Markdown',
	);

	const liveStatus = $derived(status === 'copied' || status === 'failed' ? `${label}.` : '');

	$effect(() => {
		currentPathname;
		status = 'idle';

		return () => {
			if (resetTimeout !== undefined) {
				window.clearTimeout(resetTimeout);
				resetTimeout = undefined;
			}
		};
	});

	const copyPage = async () => {
		const pathname = currentPathname;
		status = 'copying';

		try {
			const markdown = await loadPageMarkdown(pathname);
			if (pathname !== currentPathname) return;

			await navigator.clipboard.writeText(markdown);
			if (pathname !== currentPathname) return;

			status = 'copied';
		} catch {
			if (pathname !== currentPathname) return;
			status = 'failed';
		}

		if (resetTimeout !== undefined) window.clearTimeout(resetTimeout);
		resetTimeout = window.setTimeout(() => (status = 'idle'), 1_500);
	};
</script>

<div data-no-markdown class={className}>
	<button class="text-foreground-light text-xs flex items-center gap-1.5 hover:text-foreground-default transition-colors cursor-pointer" onclick={copyPage}>
		{#if status === 'copied'}
			<CheckSvg class="text-green-500" />
		{:else if status === 'copying'}
			<LoadingSpinnerSvg class="size-3" />
		{:else}
			<CopySvg />
		{/if}
		{label}
	</button>

	<p class="sr-only" aria-live="polite">{liveStatus}</p>
</div>
