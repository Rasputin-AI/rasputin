<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { authClient, hasSignedOAuthQuery } from '$lib/shared/auth';
	import { ROUTES } from '~core/constants';
	import { runtimePublicFeatures } from '~core/origin/runtime-origins';
	import { BookSvg } from '~ui/lib/assets';
	import { Button, Divider, GoogleAuthButton, Input, Wrapper } from '~ui/lib/components';
	import LastUsedAuthBadge from './last-used-auth-badge.svelte';
	import {
		type AuthFieldErrors,
		formatAuthError,
		hasErrors,
		resolveAuthPageCallback,
		resolveEmailAuthCallbackUrl,
		resolveSocialAuthCallbackUrl,
		validateSignIn,
		validateSignUp,
	} from './lib';
	import {
		type LastUsedAuthMethod,
		persistLastUsedAuthMethod,
		readLastUsedAuthMethod,
	} from './lib/last-used-auth-method';

	type Mode = 'sign-in' | 'sign-up';

	const authCallback = resolveAuthPageCallback(new URL(page.url));

	let mode = $state<Mode>(
		runtimePublicFeatures.email &&
			(page.url.searchParams.get('mode') === 'sign-up' || authCallback?.mode === 'sign-up')
			? 'sign-up'
			: 'sign-in',
	);
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let submitting = $state(false);
	let googleSigningIn = $state(false);
	let authError = $state<string | null>(authCallback?.error ?? null);
	let fieldErrors = $state<AuthFieldErrors>({});
	let lastUsed = $state<LastUsedAuthMethod | null>(null);

	const setMode = (next: Mode) => {
		mode = next;
		authError = null;
		fieldErrors = {};
	};

	const handleGoogleSignIn = async () => {
		googleSigningIn = true;
		persistLastUsedAuthMethod('google');
		lastUsed = 'google';
		try {
			const { error } = await authClient.signIn.social({
				provider: 'google',
				callbackURL: resolveSocialAuthCallbackUrl(page.url, ROUTES.web.dashboard.root),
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

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		authError = null;
		fieldErrors = {};

		const errs =
			mode === 'sign-in' ? validateSignIn(email, password) : validateSignUp(name, email, password);

		if (hasErrors(errs)) {
			fieldErrors = errs;
			return;
		}

		submitting = true;
		try {
			if (mode === 'sign-in') {
				const { error } = await authClient.signIn.email({
					email: email.toLowerCase(),
					password,
					callbackURL: resolveEmailAuthCallbackUrl(page.url, ROUTES.web.dashboard.root),
				});

				if (error) {
					authError = formatAuthError(error.message ?? 'unknown_error');
					return;
				}
			} else {
				const { error } = await authClient.signUp.email({
					name: name.trim(),
					email: email.toLowerCase(),
					password,
					callbackURL: resolveEmailAuthCallbackUrl(page.url, ROUTES.web.verifyEmail),
				});

				if (error) {
					authError = formatAuthError(error.message ?? 'unknown_error');
					return;
				}
			}

			persistLastUsedAuthMethod('email');
			lastUsed = 'email';

			if (hasSignedOAuthQuery(page.url)) return;

			window.location.href =
				mode === 'sign-up'
					? `${window.location.origin}${ROUTES.web.verifyEmail}`
					: window.location.origin + ROUTES.web.dashboard.root;
		} finally {
			submitting = false;
		}
	};

	onMount(() => {
		lastUsed = readLastUsedAuthMethod();
		if (!authCallback) return;

		void goto(authCallback.cleanUrl, {
			replaceState: true,
			keepFocus: true,
			noScroll: true,
		});
	});
</script>

<svelte:window
	onpageshow={(event) => {
		if (event.persisted) googleSigningIn = false;
	}}
/>

<a class="contents" href={ROUTES.web.root}>
	<img
		draggable="false"
		src="/logos/rasputin-logo-transparent-bg-v1.png"
		alt="Rasputin"
		class="fixed top-6 left-6 h-8 w-8 select-none"
		style="transform: rotate(-7deg);"
	/>
</a>

<a class="contents" href="{ROUTES.web.documentation.root}" target="_blank" rel="noopener noreferrer">
	<Button class="fixed top-6 right-6" sm>
		{#snippet icon()}
			<BookSvg />
			Documentation
		{/snippet}
	</Button>
</a>

<Wrapper class="min-h-svh">
	<div class="flex w-full flex-1 flex-col items-center justify-center px-4 py-10">
		<div class="w-full max-w-md p-8 sm:p-0">
			<header class="mb-8 text-center">
				<h1 class="text-xl font-medium text-foreground-default">
					{mode === 'sign-in' ? 'Sign in to Rasputin' : 'Sign up to Rasputin'}
				</h1>
			</header>

			{#if runtimePublicFeatures.googleSignIn}
				<LastUsedAuthBadge show={lastUsed === 'google'}>
					<GoogleAuthButton disabled={submitting || googleSigningIn} onclick={handleGoogleSignIn} />
				</LastUsedAuthBadge>

				<Divider classes={{ container: 'my-6', dividerLine: 'border-border-default!', labelText: 'text-foreground-default!' }} />
			{/if}

			<form class="flex flex-col gap-4" onsubmit={handleSubmit} novalidate>
				{#if mode === 'sign-up'}
					<Input label="Name" name="name" md placeholder="John Doe" bind:value={name} error={fieldErrors.name} />
				{/if}
				
				<div class="flex w-full flex-col gap-1.5">
					<div class="flex items-center justify-between gap-2">
						<label for="auth-email" class="text-sm font-medium text-foreground-default">Email</label>
						<LastUsedAuthBadge inline show={lastUsed === 'email'} />
					</div>

					<Input
						id="auth-email"
						name="email"
						type="email"
						md
						placeholder="you@example.com"
						bind:value={email}
						autocomplete="email"
						error={fieldErrors.email}
					/>
				</div>
				
				<Input
					label="Password"
					name="password"
					placeholder="●●●●●●●●"
					md
					revealable
					bind:value={password}
					autocomplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
					error={fieldErrors.password}
				/>

				{#if authError && !submitting}
					<p class="text-center text-sm text-destructive-default" role="alert">{authError}</p>
				{/if}

				<Button class="mt-2 w-full" primary loading={submitting} type="submit">Continue</Button>
			</form>

			{#if runtimePublicFeatures.email}
				<p class="mt-8 text-center text-sm text-foreground-light">
					{#if mode === 'sign-in'}
						Don't have an account?
						<button
							type="button"
							class="cursor-pointer text-brand-link"
							onclick={() => setMode('sign-up')}
						>
							Sign up
						</button>
					{:else}
						Already have an account?
						<button
							type="button"
							class="cursor-pointer text-brand-link"
							onclick={() => setMode('sign-in')}
						>
							Sign in
						</button>
					{/if}
				</p>
			{/if}
		</div>
	</div>
</Wrapper>
