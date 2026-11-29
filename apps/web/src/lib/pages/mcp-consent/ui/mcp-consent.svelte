<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { McpConsentContext } from '~core/data-types';
	import { ExclamationCircleSvg } from '~ui/lib/assets';
	import { BackButton, Wrapper } from '~ui/lib/components';
	import { submitMcpConsent } from '../lib/submit-mcp-consent';
	import McpConsentRequest from './mcp-consent-request.svelte';

	interface Props {
		context: McpConsentContext;
	}

	let { context }: Props = $props();

	let submitting = $state<'allow' | 'deny' | null>(null);
	let consentError = $state<string | null>(null);

	const ready = $derived(context.type === 'ready' ? context : null);

	const submit = async (accept: boolean) => {
		if (submitting) return;
		submitting = accept ? 'allow' : 'deny';
		consentError = null;
		try {
			const result = await submitMcpConsent(accept);
			if (!result.ok) consentError = result.message;
		} catch {
			consentError = 'Something went wrong. Try again.';
		} finally {
			submitting = null;
		}
	};
</script>

<a class="contents" href={ROUTES.web.root}>
	<img
		draggable="false"
		src="/logos/rasputin-logo-transparent-bg-v1.png"
		alt="Rasputin"
		class="fixed top-6 left-6 h-8 w-8 select-none"
		style="transform: rotate(-7deg);"
	/>
</a>

<Wrapper class="min-h-svh">
	<div class="flex w-full flex-1 flex-col items-center justify-center px-4 py-10">
		{#if context.type === 'invalid'}
			<section class="w-full max-w-md p-8 text-center sm:p-0">
				<div
					class="mx-auto flex size-11 items-center justify-center rounded-lg border border-border-default bg-background-default text-foreground-light"
				>
					<ExclamationCircleSvg class="size-5" />
				</div>
				<h1 class="mt-6 text-xl font-medium tracking-card text-foreground-default">
					Authorization request expired
				</h1>
				<p class="mt-2 text-sm leading-body text-foreground-light">
					This request is invalid or has expired. Return to the application and try connecting
					again.
				</p>
				<div class="mt-8 flex justify-center">
					<BackButton href={ROUTES.web.root} label="Back to Rasputin" />
				</div>
			</section>
		{:else if ready}
			<McpConsentRequest {ready} {submitting} {consentError} {submit} />
		{/if}
	</div>
</Wrapper>
