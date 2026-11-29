<script lang="ts">
	import { formatAuthError } from '$lib/pages/auth/lib';
	import { authClient } from '$lib/shared/auth';
	import { api } from '~api';
	import { ROUTES } from '~core/constants';
	import { Button, Input } from '~ui/lib/components';
	import { hasInviteAuthErrors, validateInviteSignUp } from '../../lib/invite-auth-validation';

	interface Props {
		email: string;
		invitationId: string;
		inviteUrl: string;
	}

	let { email, invitationId, inviteUrl }: Props = $props();

	let name = $state('');
	let password = $state('');
	let submitting = $state(false);
	let authError = $state<string | null>(null);
	let fieldErrors = $state<{ name?: string; password?: string }>({});

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		authError = null;
		fieldErrors = {};

		const errs = validateInviteSignUp(name, password);
		if (hasInviteAuthErrors(errs)) {
			fieldErrors = errs;
			return;
		}

		submitting = true;
		try {
			const { error: signUpError } = await api.users.invitations.signUp.post({
				invitationId,
				name: name.trim(),
				password,
			});

			if (signUpError) {
				authError = formatAuthError(signUpError.value.message ?? 'unknown_error');
				return;
			}

			const verifyEmailUrl = `${window.location.origin}${ROUTES.web.verifyEmail}`;

			const { error: signInError } = await authClient.signIn.email({
				email: email.toLowerCase(),
				password,
				callbackURL: verifyEmailUrl,
			});

			if (signInError) {
				authError = formatAuthError(signInError.message ?? 'unknown_error');
				return;
			}

			const { error: acceptError } = await authClient.organization.acceptInvitation({
				invitationId,
			});

			window.location.assign(acceptError ? inviteUrl : ROUTES.web.verifyEmail);
		} catch {
			authError = formatAuthError('unknown_error');
		} finally {
			submitting = false;
		}
	};
</script>

<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
	<Input
		label="Name"
		name="name"
		md
		placeholder="Your name"
		bind:value={name}
		autocomplete="name"
		error={fieldErrors.name}
	/>
	<Input
		label="Password"
		name="password"
		placeholder="●●●●●●●●"
		md
		revealable
		bind:value={password}
		autocomplete="new-password"
		error={fieldErrors.password}
	/>
	{#if authError}
		<p class="text-center text-sm text-destructive-default" role="alert">{authError}</p>
	{/if}
	<Button class="mt-2" primary loading={submitting} type="submit">Create account and continue</Button>
</form>
