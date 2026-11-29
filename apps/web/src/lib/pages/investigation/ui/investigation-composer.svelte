<script lang="ts">
	import { handleBillingBlock } from '$lib/shared/billing';
	import { user } from '$lib/shared/stores';
	import { CircleStopSvg, SendSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import type { InvestigationChanges } from '../lib/investigation-changes.svelte';
	import type { InvestigationConversation } from '../lib/investigation-conversation.svelte';
	import type { InvestigationPullRequest } from '../lib/investigation-pull-request.svelte';
	import InvestigationComposerActions from './investigation-composer-actions.svelte';

	interface Props {
		conversation: InvestigationConversation;
		changes: InvestigationChanges;
		pullRequest: InvestigationPullRequest;
		initialRun: boolean;
		resolved: boolean;
		changesOpen: boolean;
		onToggleChanges: () => void;
		onSent: () => void;
	}

	let {
		conversation,
		changes,
		pullRequest,
		initialRun,
		resolved,
		changesOpen,
		onToggleChanges,
		onSent,
	}: Props = $props();

	let draft = $state('');
	const session = $derived(conversation.session);
	const sessionState = $derived(conversation.state);
	const working = $derived(!!session?.workspaceReady && session.status.type !== 'idle');
	const busy = $derived(working || initialRun || sessionState.loading || sessionState.sending);
	const showActions = $derived(
		changes.hasChanges || !!changes.state.error || pullRequest.available || !!pullRequest.prUrl,
	);
	const disabled = $derived(
		!session ||
			initialRun ||
			resolved ||
			!!sessionState.error ||
			sessionState.sending ||
			pullRequest.state.publishing,
	);
	const organizationId = $derived($user?.organization?.id);
	const canSend = $derived(!!session?.canSendMessage && !disabled && !sessionState.loading);

	const send = async () => {
		const text = draft.trim();
		if (!canSend || !text) return;
		const result = await conversation.send(text);
		if (result.ok) {
			draft = '';
			onSent();
		} else if (result.code) {
			handleBillingBlock({
				code: result.code,
				message: result.message,
				organizationId,
			});
		}
	};
</script>

<div class="shrink-0 overflow-y-auto [scrollbar-gutter:stable_both-edges]">
	<div class={['mx-auto w-full max-w-3xl space-y-3 px-4 pb-5', showActions && 'pt-3']}>
		<InvestigationComposerActions {changes} {pullRequest} {busy} {changesOpen} {onToggleChanges} />

		{#if sessionState.error}
			<p class="text-xs text-error" role="alert">{sessionState.error}</p>
		{/if}

		{#if session?.readOnly || resolved}
			<p class="text-xs text-foreground-lighter">
				This investigation is closed. Its conversation is saved for reference.
			</p>
		{:else if session}
			<form
				class="space-y-3 rounded-xl border border-border-default bg-background-control p-3 focus-within:border-border-strong"
				onsubmit={(event) => {
					event.preventDefault();
					void send();
				}}
			>
				<label for="investigation-message" class="sr-only">Message Rasputin</label>
				<textarea
					id="investigation-message"
					bind:value={draft}
					rows="3"
					maxlength="32000"
					{disabled}
					placeholder={initialRun
						? 'Follow up when the initial investigation finishes…'
						: 'Ask a question, add context, or ask the agent to refine its fix…'}
					class="w-full resize-none bg-transparent px-1 py-1.5 text-sm text-foreground-default outline-none placeholder:text-foreground-muted disabled:cursor-not-allowed disabled:opacity-50"
					onkeydown={(event) => {
						if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
							event.preventDefault();
							void send();
						}
					}}
				></textarea>

				<div class="flex items-center justify-end gap-3">
					{#if session.status.type === 'busy'}
						<Button sm loading={sessionState.stopping} onclick={() => conversation.stop()}>
							Stop agent
							{#snippet icon()}
								<CircleStopSvg class="size-3.5" />
							{/snippet}
						</Button>
					{:else}
						<Button
							sm
							primary
							type="submit"
							disabled={!canSend || !draft.trim()}
							loading={sessionState.sending}
						>
							Send
							{#snippet icon()}
								<SendSvg class="size-3.5" />
							{/snippet}
						</Button>
					{/if}
				</div>
			</form>
		{/if}

		{#if sessionState.actionError}
			<p class="text-xs text-error" role="alert">{sessionState.actionError}</p>
		{/if}
	</div>
</div>
