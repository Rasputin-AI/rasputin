<script lang="ts">
	import type { TeamMember } from '../lib';

	interface Props {
		members: TeamMember[];
		currentUserId: string;
	}

	let { members, currentUserId }: Props = $props();
</script>

{#if members.length === 0}
	<p class="py-10 text-center text-sm text-foreground-light">No members yet</p>
{:else}
	<div class="flex flex-col gap-3">
		{#each members as member (member.id)}
			<div class="rounded-md border border-border-default bg-background-surface-100 p-4">
				<p class="truncate text-sm font-medium text-foreground-default">
					{member.name}
					{#if member.userId === currentUserId}
						<span class="font-normal text-foreground-lighter">You</span>
					{/if}
				</p>
				<p class="truncate text-sm text-foreground-light">{member.email}</p>
			</div>
		{/each}
	</div>
{/if}
