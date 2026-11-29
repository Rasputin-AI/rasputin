<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/shared/stores';
	import { runtimePublicFeatures } from '~core/origin/runtime-origins';
	import type { InvitationSchema } from '~db/schemas';
	import { LoadingSpinnerSvg, PlusSvg } from '~ui/lib/assets';
	import { Button, TabPanel, Tabs, Wrapper } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { canManageTeam, fetchTeamInvitations, fetchTeamMembers, type TeamMember } from '../lib';
	import InviteMemberModal from './invite-member-modal.svelte';
	import RevokeInvitationModal from './revoke-invitation-modal.svelte';
	import TeamInvitations from './team-invitations.svelte';
	import TeamMembers from './team-members.svelte';

	type TeamTab = 'members' | 'invitations';

	const teamTabs: { value: TeamTab; label: string }[] = [
		{ value: 'members', label: 'Members' },
		{ value: 'invitations', label: 'Invitations' },
	];

	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let members = $state<TeamMember[]>([]);
	let invitations = $state<InvitationSchema[]>([]);
	let activeTab = $state<TeamTab>('members');

	const organization = $derived($user?.organization);
	const currentMember = $derived(members.find((member) => member.userId === $user?.id));

	const canInvite = $derived(
		Boolean(currentMember && canManageTeam(currentMember.role) && runtimePublicFeatures.email),
	);

	const canRevoke = $derived(Boolean(currentMember && canManageTeam(currentMember.role)));

	const openInviteModal = () => {
		if (!organization) return;

		modals.show({
			title: 'Invite member',
			component: InviteMemberModal,
			componentProps: {
				organizationId: organization.id,
				organizationName: organization.name,
				onInvited: (next: InvitationSchema[]) => {
					const sentIds = new Set(next.map((invitation) => invitation.id));
					invitations = [
						...next,
						...invitations.filter((invitation) => !sentIds.has(invitation.id)),
					];
					activeTab = 'invitations';
				},
			},
		});
	};

	const openRevokeModal = (invitation: InvitationSchema) => {
		if (!organization) return;

		modals.show({
			title: 'Revoke invitation',
			component: RevokeInvitationModal,
			componentProps: {
				invitationId: invitation.id,
				invitationEmail: invitation.email,
				organizationName: organization.name,
				onRevoked: () => {
					invitations = invitations.map((item) =>
						item.id === invitation.id ? { ...item, status: 'canceled' } : item,
					);
				},
			},
		});
	};

	onMount(async () => {
		const organizationId = organization?.id;
		if (!organizationId) {
			errorMessage = 'No active organization';
			loading = false;
			return;
		}

		try {
			const [nextMembers, nextInvitations] = await Promise.all([
				fetchTeamMembers(organizationId),
				fetchTeamInvitations(organizationId),
			]);
			members = nextMembers;
			invitations = nextInvitations;
		} catch (error: unknown) {
			errorMessage = error instanceof Error ? error.message : 'Failed to load team';
		} finally {
			loading = false;
		}
	});
</script>

<Wrapper contained class="flex h-full min-h-0 flex-col overflow-hidden pt-12 pb-6">
	<div class="mx-auto flex h-full min-h-0 w-full flex-col">
		{#if loading}
			<div class="flex items-center gap-2 py-10 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				<span>Loading team…</span>
			</div>
		{:else if errorMessage}
			<p class="py-10 text-center text-sm text-error">{errorMessage}</p>
		{:else}
			<div class="flex shrink-0 flex-col gap-5 pb-5">
				<div class="flex items-start justify-between gap-4">
					<h1 class="text-2xl font-medium tracking-tight text-foreground-default">Team</h1>
					{#if canInvite}
						<Button primary sm onclick={openInviteModal}>
							{#snippet icon()}
								<PlusSvg />
							{/snippet}
							Invite member
						</Button>
					{/if}
				</div>

				<Tabs
					value={activeTab}
					tabs={teamTabs}
					variant="underline"
					ariaLabel="Team views"
					onChange={(value: TeamTab) => (activeTab = value)}
				/>
			</div>

			<div class="no-scrollbar min-h-0 flex-1 overflow-y-auto">
				<TabPanel active={activeTab === 'members'}>
					<TeamMembers {members} currentUserId={$user?.id ?? ''} />
				</TabPanel>
				<TabPanel active={activeTab === 'invitations'}>
					<TeamInvitations {invitations} {canRevoke} onRevoke={openRevokeModal} />
				</TabPanel>
			</div>
		{/if}
	</div>
</Wrapper>
