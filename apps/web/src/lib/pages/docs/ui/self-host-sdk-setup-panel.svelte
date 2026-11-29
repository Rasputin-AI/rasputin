<script lang="ts">
	import { highlightCode } from '$lib/shared/highlight-code';
	import '$lib/shared/syntax-highlight.css';
	import { CheckSvg, CopySvg } from '~ui/lib/assets';
	import {
		attachSdkSnippetHeight,
		attachSelectedSdkTabMetrics,
		nextSelfHostSdkId,
		SELF_HOST_DEFAULT_SDK,
		SELF_HOST_SDK_SETUP,
		type SelfHostSdkId,
	} from '../lib/self-host-sdk-setup';
	import SelfHostSdkSetupTab from './self-host-sdk-setup-tab.svelte';

	let selectedId = $state<SelfHostSdkId>(SELF_HOST_DEFAULT_SDK);
	let copied = $state(false);
	let resetTimeout: number | undefined;
	let indicatorLeft = $state(0);
	let indicatorWidth = $state(0);
	let snippetHeight = $state<number | undefined>();

	const selected = $derived.by(() => {
		const match = SELF_HOST_SDK_SETUP.find((sdk) => sdk.id === selectedId);

		if (!match) {
			throw new Error(`Unknown self-host SDK: ${selectedId}`);
		}

		return match;
	});

	const highlightedSnippet = $derived(highlightCode(selected.snippet, 'typescript'));

	const setIndicatorMetrics = (left: number, width: number) => {
		indicatorLeft = left;
		indicatorWidth = width;
	};

	const setSnippetHeight = (height: number) => {
		snippetHeight = height;
	};

	const selectSdk = (id: SelfHostSdkId) => {
		selectedId = id;
		copied = false;
		if (resetTimeout) window.clearTimeout(resetTimeout);
	};

	const copySnippet = async () => {
		await navigator.clipboard.writeText(selected.snippet);
		copied = true;
		if (resetTimeout) window.clearTimeout(resetTimeout);
		resetTimeout = window.setTimeout(() => (copied = false), 2_000);
	};

	const onTabListKeydown = (event: KeyboardEvent) => {
		const nextId = nextSelfHostSdkId(selectedId, event.key);
		const list = event.currentTarget;

		if (!nextId || !(list instanceof HTMLElement)) {
			return;
		}

		event.preventDefault();
		selectSdk(nextId);
		queueMicrotask(() => {
			const tab = list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
			tab?.focus();
			tab?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
		});
	};
</script>

<div class="mb-4 overflow-hidden rounded-md border border-border-default bg-background-surface-100">
	<div class="flex">
		<div
			class="relative flex min-w-0 flex-1 overflow-x-auto border-b border-border-default no-scrollbar"
			role="tablist"
			tabindex="-1"
			aria-label="Choose your SDK"
			onkeydown={onTabListKeydown}
			{@attach attachSelectedSdkTabMetrics(selectedId, setIndicatorMetrics)}
		>
			{#each SELF_HOST_SDK_SETUP as sdk (sdk.id)}
				<SelfHostSdkSetupTab {sdk} active={selectedId === sdk.id} onselect={() => selectSdk(sdk.id)} />
			{/each}
			<span
				class={[
					'pointer-events-none absolute bottom-0 h-0.5 bg-border-brand motion-safe:transition-[transform,width] motion-safe:duration-200 motion-safe:ease-out',
					indicatorWidth === 0 && 'opacity-0',
				]}
				style:transform="translate3d({indicatorLeft}px, 0, 0)"
				style:width="{indicatorWidth}px"
				aria-hidden="true"
			></span>
		</div>
		<button
			type="button"
			class="flex shrink-0 cursor-pointer items-center justify-center border-b border-l border-border-default px-3 text-foreground-lighter hover:text-foreground-default focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-link"
			aria-label={copied ? 'Copied.' : 'Copy'}
			onclick={copySnippet}
		>
			{#if copied}
				<CheckSvg class="size-4" />
			{:else}
				<CopySvg class="size-4" />
			{/if}
		</button>
	</div>

	<div
		id="self-host-sdk-setup"
		class="overflow-hidden bg-background-alternative motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out"
		style:height={snippetHeight === undefined ? undefined : `${snippetHeight}px`}
		role="tabpanel"
		aria-labelledby="self-host-sdk-tab-{selectedId}"
	>
		<pre
			class="syntax-highlight m-0 overflow-x-auto px-4 py-4 font-mono text-xs leading-relaxed"
			{@attach attachSdkSnippetHeight(setSnippetHeight)}
		><code class="hljs bg-transparent p-0 whitespace-pre">{@html highlightedSnippet}</code></pre>
	</div>
</div>

<p class="sr-only" aria-live="polite">{copied ? 'Copied.' : ''}</p>
