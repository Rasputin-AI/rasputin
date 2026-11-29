<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ROUTES } from '~core/constants';
	import type { InviteScenario } from '~core/data-types';
	import { Button, Wrapper } from '~ui/lib/components';
	import NeedsLoginInvitation from './scenarios/needs-login-invitation.svelte';
	import WrongAccountInvitation from './scenarios/wrong-account-invitation.svelte';

	interface Props {
		scenario: InviteScenario;
	}

	let { scenario }: Props = $props();

	const invitationId = $derived(page.params.id ?? '');
	const inviteUrl = $derived(`${page.url.origin}${ROUTES.web.acceptInvitation}/${invitationId}`);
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
		<div class="w-full max-w-md p-8 sm:p-0">
			{#if scenario.type === 'invalid'}
				<header class="mb-8 text-center">
					<h1 class="text-xl font-medium text-foreground-default">Invalid invitation</h1>
					<p class="mt-2 text-sm text-foreground-light">
						This invitation link is invalid or has been deleted.
					</p>
				</header>
			{:else if scenario.type === 'expired'}
				<header class="mb-8 text-center">
					<h1 class="text-xl font-medium text-foreground-default">Invitation expired</h1>
					<p class="mt-2 text-sm text-foreground-light">
						This invitation has expired. Ask someone on the team to send a new one.
					</p>
				</header>
			{:else if scenario.type === 'already_accepted'}
				<header class="mb-8 text-center">
					<h1 class="text-xl font-medium text-foreground-default">Already accepted</h1>
					<p class="mt-2 text-sm text-foreground-light">
						This invitation has already been accepted.
					</p>
				</header>
				<div class="flex justify-center">
					<Button primary onclick={() => goto(ROUTES.web.auth)}>Sign in</Button>
				</div>
			{:else if scenario.type === 'cancelled'}
				<header class="mb-8 text-center">
					<h1 class="text-xl font-medium text-foreground-default">Invitation cancelled</h1>
					<p class="mt-2 text-sm text-foreground-light">
						This invitation was cancelled. Contact the team if you still need access.
					</p>
				</header>
			{:else if scenario.type === 'wrong_account'}
				<WrongAccountInvitation
					loggedInEmail={scenario.loggedInEmail}
					inviteEmail={scenario.inviteEmail}
					invitation={scenario.invitation}
				/>
			{:else if scenario.type === 'needs_login'}
				<NeedsLoginInvitation
					invitation={scenario.invitation}
					accountExists={scenario.accountExists}
					{invitationId}
					{inviteUrl}
				/>
			{/if}
		</div>
	</div>
</Wrapper>
