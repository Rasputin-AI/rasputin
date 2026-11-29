<script lang="ts">
	import { CheckSvg, CopySvg } from '~ui/lib/assets';
	import {
		attachElementHeight,
		attachSelectedTabMetrics,
		LANDING_PAGE_CONNECT_AGENT_CLIENTS,
		LANDING_PAGE_DEFAULT_CONNECT_AGENT_CLIENT,
		type LandingPageConnectAgentClientId,
		nextConnectAgentClientId,
	} from '../lib/landing-page-connect-agent';
	import LandingPageConnectAgentTab from './landing-page-connect-agent-tab.svelte';

	let selectedId = $state<LandingPageConnectAgentClientId>(
		LANDING_PAGE_DEFAULT_CONNECT_AGENT_CLIENT,
	);
	let copied = $state(false);
	let resetTimeout: number | undefined;
	let indicatorLeft = $state(0);
	let indicatorWidth = $state(0);
	let snippetHeight = $state<number | undefined>();

	const selected = $derived.by(() => {
		const match = LANDING_PAGE_CONNECT_AGENT_CLIENTS.find((client) => client.id === selectedId);

		if (!match) {
			throw new Error(`Unknown connect-agent client: ${selectedId}`);
		}

		return match;
	});

	const setIndicatorMetrics = (left: number, width: number) => {
		indicatorLeft = left;
		indicatorWidth = width;
	};

	const setSnippetHeight = (height: number) => {
		snippetHeight = height;
	};

	const selectClient = (id: LandingPageConnectAgentClientId) => {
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
		const nextId = nextConnectAgentClientId(selectedId, event.key);
		const list = event.currentTarget;

		if (!nextId || !(list instanceof HTMLElement)) {
			return;
		}

		event.preventDefault();
		selectClient(nextId);
		queueMicrotask(() => {
			const tab = list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
			tab?.focus();
			tab?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
		});
	};
</script>

<div class="overflow-hidden rounded-md border border-border-default bg-background-surface-100">
	<div class="flex">
		<div
			class="relative flex min-w-0 flex-1 overflow-x-auto border-b border-border-default no-scrollbar"
			role="tablist"
			tabindex="-1"
			aria-label="Connect your agent"
			onkeydown={onTabListKeydown}
			{@attach attachSelectedTabMetrics(selectedId, setIndicatorMetrics)}
		>
			{#each LANDING_PAGE_CONNECT_AGENT_CLIENTS as client (client.id)}
				<LandingPageConnectAgentTab
					{client}
					active={selectedId === client.id}
					onselect={() => selectClient(client.id)}
				/>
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
		id="connect-agent-setup"
		class="overflow-hidden bg-background-alternative motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out"
		style:height={snippetHeight === undefined ? undefined : `${snippetHeight}px`}
		role="tabpanel"
		aria-labelledby="connect-agent-tab-{selectedId}"
	>
		<pre
			class="m-0 overflow-x-auto px-4 py-4 font-mono text-sm leading-relaxed text-foreground-default"
			{@attach attachElementHeight(setSnippetHeight)}
		><code class="bg-transparent p-0 whitespace-pre">{selected.snippet}</code></pre>
	</div>
</div>

<p class="sr-only" aria-live="polite">{copied ? 'Copied.' : ''}</p>
