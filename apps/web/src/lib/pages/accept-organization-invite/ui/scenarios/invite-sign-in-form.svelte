<script lang="ts">
	import { formatAuthError, hasErrors, validateSignIn } from '$lib/pages/auth/lib';
	import { authClient } from '$lib/shared/auth';
	import { Button, Input } from '~ui/lib/components';

	interface Props {
		email: string;
		inviteUrl: string;
	}

	let { email, inviteUrl }: Props = $props();

	let password = $state('');
	let submitting = $state(false);
	let authError = $state<string | null>(null);
	let passwordError = $state<string | undefined>();

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		authError = null;
		passwordError = undefined;

		const errs = validateSignIn(email, password);
		if (hasErrors(errs)) {
			passwordError = errs.password;
			return;
		}

		submitting = true;
		try {
			const { error } = await authClient.signIn.email({
				email: email.toLowerCase(),
				password,
				callbackURL: inviteUrl,
			});

			if (error) {
				authError = formatAuthError(error.message ?? 'unknown_error');
				return;
			}

			window.location.assign(inviteUrl);
		} catch {
			authError = formatAuthError('unknown_error');
		} finally {
			submitting = false;
		}
	};
</script>

<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
	<Input
		label="Password"
		name="password"
		placeholder="●●●●●●●●"
		md
		revealable
		bind:value={password}
		autocomplete="current-password"
		error={passwordError}
	/>
	
	{#if authError}
		<p class="text-center text-sm text-destructive-default" role="alert">{authError}</p>
	{/if}
	
	<Button class="mt-2" primary loading={submitting} type="submit">Sign in and continue</Button>
</form>
