<script lang="ts">
	import { formatAuthError } from '$lib/pages/auth/lib';
	import { authClient } from '$lib/shared/auth';
	import type { InviteDetails } from '~core/data-types';
	import { Divider, GoogleAuthButton } from '~ui/lib/components';
	import InviteSignInForm from './invite-sign-in-form.svelte';
	import InviteSignUpForm from './invite-sign-up-form.svelte';

	interface Props {
		invitation: InviteDetails;
		accountExists: boolean;
		invitationId: string;
		inviteUrl: string;
	}

	let { invitation, accountExists, invitationId, inviteUrl }: Props = $props();

	let googleSigningIn = $state(false);
	let authError = $state<string | null>(null);

	const handleGoogleSignIn = async () => {
		googleSigningIn = true;
		authError = null;

		try {
			const { error } = await authClient.signIn.social({
				provider: 'google',
				callbackURL: inviteUrl,
				loginHint: invitation.email,
			});

			if (error) {
				authError = formatAuthError(error.message ?? 'unknown_error');
				googleSigningIn = false;
			}
		} catch {
			authError = formatAuthError('unknown_error');
			googleSigningIn = false;
		}
	};
</script>

<svelte:window
	onpageshow={(event) => {
		if (event.persisted) googleSigningIn = false;
	}}
/>

<header class="mb-8 text-center">
	<h1 class="text-xl font-medium text-foreground-default">
		Join {invitation.organizationName}
	</h1>
	<p class="mt-2 text-sm text-foreground-light">
		{#if accountExists}
			Sign in with <strong>{invitation.email}</strong> to accept your invitation.
		{:else}
			Create an account with <strong>{invitation.email}</strong> to accept your invitation.
		{/if}
	</p>
</header>

<GoogleAuthButton disabled={googleSigningIn} onclick={handleGoogleSignIn} />

<Divider
	classes={{
		container: 'my-6',
		dividerLine: 'border-border-default!',
		labelText: 'text-foreground-default!',
	}}
/>

{#if authError}
	<p class="mb-4 text-center text-sm text-destructive-default" role="alert">{authError}</p>
{/if}

{#if accountExists}
	<InviteSignInForm email={invitation.email} {inviteUrl} />
{:else}
	<InviteSignUpForm email={invitation.email} {invitationId} {inviteUrl} />
{/if}
