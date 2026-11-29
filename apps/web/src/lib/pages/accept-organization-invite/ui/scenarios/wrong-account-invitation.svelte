<script lang="ts">
	import { authClient } from '$lib/shared/auth';
	import type { InviteDetails } from '~core/data-types';
	import { Button } from '~ui/lib/components';

	interface Props {
		loggedInEmail: string;
		inviteEmail: string;
		invitation: InviteDetails;
	}

	let { loggedInEmail, inviteEmail, invitation }: Props = $props();

	let submitting = $state(false);

	const handleSignOut = async () => {
		submitting = true;
		try {
			await authClient.signOut();
			window.location.reload();
		} finally {
			submitting = false;
		}
	};
</script>

<header class="mb-8 text-center">
	<h1 class="text-xl font-medium text-foreground-default">Wrong account</h1>
	<p class="mt-2 text-sm text-foreground-light">
		You are signed in as <strong>{loggedInEmail}</strong>, but this invitation was sent to
		<strong>{inviteEmail}</strong>. Sign out and continue as the invited email to join
		<strong>{invitation.organizationName}</strong>.
	</p>
</header>

<div class="flex justify-center">
	<Button primary loading={submitting} onclick={handleSignOut}>Sign out</Button>
</div>
