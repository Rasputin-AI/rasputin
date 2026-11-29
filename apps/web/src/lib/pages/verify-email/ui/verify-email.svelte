<script lang="ts">
	import { page } from '$app/state';
	import { formatAuthError } from '$lib/pages/auth/lib';
	import { authClient, hasSignedOAuthQuery } from '$lib/shared/auth';
	import { user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { OtpInput, Wrapper } from '~ui/lib/components';

	let otp = $state('');
	let submitting = $state(false);
	let sending = $state(false);
	let authError = $state<string | null>(null);

	const sendOtp = async () => {
		const email = $user?.email;
		if (!email || sending || submitting) return;

		sending = true;
		authError = null;
		try {
			const { error } = await authClient.emailOtp.sendVerificationOtp({
				email,
				type: 'email-verification',
			});
			if (error) {
				authError = formatAuthError(error.message ?? 'unknown_error');
			}
		} catch {
			authError = formatAuthError('unknown_error');
		} finally {
			sending = false;
		}
	};

	const verify = async () => {
		const email = $user?.email;
		if (!email || otp.length !== 6 || submitting) return;

		submitting = true;
		authError = null;
		try {
			const { error } = await authClient.emailOtp.verifyEmail({ email, otp });
			if (error) {
				authError = formatAuthError(error.message ?? 'unknown_error');
				otp = '';
				return;
			}

			if (hasSignedOAuthQuery(page.url)) {
				const { error: continueError } = await authClient.oauth2.continue({ created: true });
				if (continueError) {
					authError = formatAuthError(continueError.message ?? 'unknown_error');
					return;
				}
				return;
			}

			const refreshed = await user.refresh();

			window.location.assign(
				refreshed.organization?.onboarding_completed_at
					? ROUTES.web.dashboard.root
					: ROUTES.web.onboarding,
			);
		} catch {
			authError = formatAuthError('unknown_error');
			otp = '';
		} finally {
			submitting = false;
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
		<div class="w-full max-w-md p-8 sm:p-0">
			<header class="mb-8 text-center">
				<h1 class="text-xl font-medium text-foreground-default">Verify your email</h1>
				<p class="mt-2 text-sm text-foreground-light">
					Enter the 6-digit code we sent to {$user?.email}.
				</p>
			</header>

			<OtpInput
				bind:value={otp}
				disabled={submitting}
				error={authError ?? undefined}
				oncomplete={verify}
			/>

			<p class="mt-8 text-center text-sm text-foreground-light">
				Didn't get a code?
				<button
					type="button"
					class="cursor-pointer text-brand-link"
					disabled={sending || submitting}
					onclick={sendOtp}
				>
					Resend
				</button>
			</p>
		</div>
	</div>
</Wrapper>
