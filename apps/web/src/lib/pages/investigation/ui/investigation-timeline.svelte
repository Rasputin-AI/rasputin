<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { InvestigationDetailSchema } from '~core/data-types';
	import { ArrowNarrowDownSvg } from '~ui/lib/assets';
	import { getInvestigationEntries } from '../lib/get-investigation-entries';
	import type { InvestigationConversation } from '../lib/investigation-conversation.svelte';
	import { enterInvestigationContent, prefersReducedMotion } from '../lib/investigation-motion';
	import { investigationWorkingMessage } from '../lib/investigation-working-message';
	import { isInitialInvestigation } from '../lib/is-initial-investigation';
	import InvestigationEntry from './investigation-entry.svelte';
	import InvestigationWorking from './investigation-working.svelte';

	interface Props {
		investigation: InvestigationDetailSchema;
		conversation: InvestigationConversation;
	}

	let { investigation, conversation }: Props = $props();

	let viewport = $state<HTMLDivElement>();
	let content = $state<HTMLDivElement>();
	let following = $state(true);

	const session = $derived(conversation.session);
	const entries = $derived(getInvestigationEntries(session));
	const working = $derived(!!session && session.status.type !== 'idle');
	const waiting = $derived(isInitialInvestigation(investigation) && entries.length === 0);
	const workingMessage = $derived(
		investigationWorkingMessage({
			workspaceReady: !!session?.workspaceReady,
			waiting,
			loading: conversation.state.loading,
			status: session?.status,
		}),
	);
	const historicalEntryIds = new Set(untrack(() => entries.map((entry) => entry.id)));

	export const scrollToLatest = async (smooth = true) => {
		following = true;
		await tick();
		viewport?.scrollTo({
			top: viewport.scrollHeight,
			behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant',
		});
	};

	export const scrollToMessage = (messageId: string) => {
		following = false;
		const node = viewport?.querySelector(`[data-message-id="${messageId}"]`);
		node?.scrollIntoView({
			block: 'center',
			behavior: prefersReducedMotion() ? 'instant' : 'smooth',
		});
	};

	const loadOlder = async () => {
		following = false;
		const height = viewport?.scrollHeight ?? 0;
		const top = viewport?.scrollTop ?? 0;
		await conversation.loadOlder();
		await tick();
		if (viewport) viewport.scrollTop = top + viewport.scrollHeight - height;
	};

	const updateFollowing = () => {
		if (viewport) {
			following = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 80;
		}
	};

	$effect(() => {
		entries;
		working;
		if (untrack(() => following)) void scrollToLatest(false);
	});

	$effect(() => {
		if (!content) return;
		const observer = new ResizeObserver(() => {
			if (following && viewport) viewport.scrollTop = viewport.scrollHeight;
		});
		observer.observe(content);
		return () => observer.disconnect();
	});
</script>

<div class="relative min-h-0 flex-1">
	<div
		bind:this={viewport}
		class="absolute inset-0 overflow-y-auto [scrollbar-gutter:stable_both-edges]"
		onscroll={updateFollowing}
	>
		<div bind:this={content} class="mx-auto flex w-full max-w-3xl flex-col px-4 py-6">
			{#if session?.before}
				<button
					type="button"
					disabled={conversation.state.loadingOlder}
					class="mb-4 cursor-pointer text-xs text-foreground-lighter hover:text-foreground-light"
					onclick={loadOlder}
				>
					{conversation.state.loadingOlder ? 'Loading…' : 'Earlier messages'}
				</button>
			{/if}
			{#each entries as entry, index (entry.id)}
				{@const animate = !historicalEntryIds.has(entry.id) && conversation.isLiveMessage(entry.messageId)}
				{@const padded = entry.type === 'message' || entry.type === 'tasks' || entry.type === 'report'}
				{@const nextType = entries[index + 1]?.type}
				{@const compactGap =
					(entry.type === 'tasks' && nextType === 'message') ||
					(entry.type === 'message' && nextType === 'tasks')}
				<div
					data-message-id={entry.messageId}
					class:pt-3={padded}
					class:pb-3={padded && !compactGap}
					in:enterInvestigationContent={{ enabled: animate }}
				>
					<InvestigationEntry {entry} {animate} />
				</div>
			{/each}

			{#if !conversation.state.error && (conversation.state.loading || working || waiting)}
				<InvestigationWorking message={workingMessage} />
			{/if}
		</div>
	</div>

	{#if !following}
		<button
			type="button"
			aria-label="Scroll to latest messages"
			title="Scroll to latest messages"
			class="absolute bottom-3 left-1/2 z-10 flex size-9 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-background-surface-200 text-foreground-light shadow-md transition-colors hover:bg-background-overlay-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-stronger"
			onclick={() => void scrollToLatest()}
		>
			<ArrowNarrowDownSvg class="size-4" />
		</button>
	{/if}
</div>
