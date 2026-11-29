<script lang="ts">
	import type { InvitationSchema } from '~db/schemas';
	import { CancelSvg } from '~ui/lib/assets';
	import { Button, InvitationStatusPill } from '~ui/lib/components';
	import { formatRelativeTimeAgo } from '~utils/date';
	import { isPendingInvitation } from '../lib/team-helpers';

	interface Props {
		invitations: InvitationSchema[];
		canRevoke: boolean;
		onRevoke: (invitation: InvitationSchema) => void;
	}

	let { invitations, canRevoke, onRevoke }: Props = $props();
</script>

{#if invitations.length === 0}
	<p class="py-10 text-center text-sm text-foreground-light">No invitations yet</p>
{:else}
	<div class="flex flex-col gap-3">
		{#each invitations as invitation (invitation.id)}
			<div
				class="flex flex-col rounded-md border border-border-default bg-background-surface-100 p-4"
			>
				<div class="flex items-start justify-between gap-3">
					<p class="min-w-0 truncate text-sm font-medium text-foreground-default">
						{invitation.email}
					</p>
					<InvitationStatusPill status={invitation.status} expiresAt={invitation.expiresAt} />
				</div>
				<div class="mt-3 flex items-center justify-between gap-2">
					<p class="text-sm text-foreground-light">
						{formatRelativeTimeAgo(invitation.createdAt, 'Invited')}
					</p>
					{#if canRevoke && isPendingInvitation(invitation)}
						<Button sm destructive onclick={() => onRevoke(invitation)}>
							{#snippet icon()}
								<CancelSvg />
							{/snippet}
							Revoke
						</Button>
					{/if}
				</div>
			</div>
		{/each}
	</div>
{/if}
