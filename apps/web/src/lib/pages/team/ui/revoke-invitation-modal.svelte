<script lang="ts">
	import { Button, ModalLayout } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { cancelTeamInvitation } from '../lib';

	interface Props {
		invitationId: string;
		invitationEmail: string;
		organizationName: string;
		onClose: () => void;
		onRevoked: () => void;
	}

	let { invitationId, invitationEmail, organizationName, onClose, onRevoked }: Props = $props();

	let submitting = $state(false);

	const handleRevoke = async () => {
		submitting = true;
		try {
			await cancelTeamInvitation(invitationId);
			onRevoked();
			onClose();
			toasts.success('Invitation revoked');
		} catch (error: unknown) {
			toasts.error(error instanceof Error ? error.message : 'Failed to revoke invitation');
		} finally {
			submitting = false;
		}
	};
</script>

<ModalLayout>
	<p class="text-sm leading-body text-foreground-light">
		Revoke the invitation for
		<span class="font-medium text-foreground-default">{invitationEmail}</span>
		to join
		<span class="font-medium text-foreground-default">{organizationName}</span>?
	</p>

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button type="button" onclick={onClose}>Cancel</Button>
			<Button type="button" destructive loading={submitting} onclick={handleRevoke}>
				Revoke invitation
			</Button>
		</div>
	{/snippet}
</ModalLayout>
