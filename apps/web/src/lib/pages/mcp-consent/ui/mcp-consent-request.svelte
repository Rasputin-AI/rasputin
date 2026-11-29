<script lang="ts">
	import type { McpConsentContext } from '~core/data-types';
	import { ArrowNarrowRightSvg, EyeSvg, KeySvg, RadarSvg, RepeatSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { httpsHref } from '../lib/https-href';
	import { mcpConsentPermissions, mcpConsentTitle } from '../lib/present-mcp-consent';

	type ReadyConsent = Extract<McpConsentContext, { type: 'ready' }>;

	interface Props {
		ready: ReadyConsent;
		submitting: 'allow' | 'deny' | null;
		consentError: string | null;
		submit: (accept: boolean) => void;
	}

	let { ready, submitting, consentError, submit }: Props = $props();

	const logoUri = $derived(httpsHref(ready.client.logoUri));
	const permissions = $derived(mcpConsentPermissions(ready));
	const busy = $derived(submitting !== null);
</script>

<section class="w-full max-w-md p-8 sm:p-0">
	<div class="flex items-center justify-center gap-3">
		<div
			class="flex size-11 items-center justify-center overflow-hidden rounded-lg border border-border-default bg-background-default"
		>
			{#if logoUri}
				<img src={logoUri} alt="" class="size-full object-cover" />
			{:else}
				<KeySvg class="size-5 text-foreground-light" />
			{/if}
		</div>
		<ArrowNarrowRightSvg class="size-5 text-foreground-lighter" />
		<div
			class="flex size-11 items-center justify-center overflow-hidden rounded-lg border border-border-default bg-background-default"
		>
			<img
				src="/logos/rasputin-logo-transparent-bg-v1.png"
				alt=""
				class="size-8 object-contain"
			/>
		</div>
	</div>

	<header class="mt-6 text-center">
		<h1 class="text-xl leading-tight font-medium tracking-card text-foreground-default">
			{mcpConsentTitle(ready.client.name)}
		</h1>
		<p class="mt-3 text-sm text-foreground-lighter">
			Signed in as {ready.account.name}
			<span class="text-foreground-light">({ready.account.email})</span>
		</p>
		<p class="mt-1 text-sm text-foreground-lighter">Returns to {ready.client.redirectHost}</p>
	</header>

	<ul class="mt-8 flex flex-col gap-6">
		{#each permissions as permission (permission.id)}
			<li class="flex gap-3">
				<div
					class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-background-alternative text-foreground-light"
				>
					{#if permission.id === 'read'}
						<EyeSvg class="size-4" />
					{:else if permission.id === 'write'}
						<RadarSvg class="size-4" />
					{:else}
						<RepeatSvg class="size-4" />
					{/if}
				</div>
				<div class="min-w-0">
					<p class="text-sm font-medium text-foreground-default">{permission.title}</p>
					<p class="mt-0.5 text-sm leading-body text-foreground-light">{permission.detail}</p>
				</div>
			</li>
		{/each}
	</ul>

	{#if consentError}
		<p class="mt-6 text-center text-sm leading-body text-destructive-default" role="alert">
			{consentError}
		</p>
	{/if}

	<div class="mt-8 flex justify-end gap-3">
		<Button md loading={submitting === 'deny'} disabled={busy} onclick={() => submit(false)}>
			Deny
		</Button>
		<Button
			md
			primary
			loading={submitting === 'allow'}
			disabled={busy}
			onclick={() => submit(true)}
		>
			Allow access
		</Button>
	</div>
</section>
