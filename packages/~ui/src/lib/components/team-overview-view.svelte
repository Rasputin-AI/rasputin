<script lang="ts">
	import TeamOverviewMemberCard from './team-overview-member-card.svelte';
	import TeamOverviewStatCard from './team-overview-stat-card.svelte';

	export type TeamOverviewStats = {
		totalMembers: number;
		managerCount: number;
		brokerCount: number;
		unassignedCount: number;
	};

	export type TeamOverviewMember = {
		id: string;
		name: string;
		email: string;
		roleLabel: string;
	};

	interface Props {
		stats: TeamOverviewStats;
		brokerAdmins: TeamOverviewMember[];
	}

	let { stats, brokerAdmins }: Props = $props();
</script>

<div class="flex flex-col gap-6">
	<div class="grid grid-cols-4 gap-3">
		<TeamOverviewStatCard label="Total members" value={stats.totalMembers} />
		<TeamOverviewStatCard label="Managers" value={stats.managerCount} />
		<TeamOverviewStatCard label="Brokers" value={stats.brokerCount} />
		<TeamOverviewStatCard label="Unassigned" value={stats.unassignedCount} destructive />
	</div>

	<section class="flex flex-col gap-2">
		<h2 class="text-[11px] font-medium tracking-[0.12em] text-foreground-lighter uppercase">
			Broker admins · {brokerAdmins.length}
		</h2>

		{#if brokerAdmins.length === 0}
			<p class="py-2 text-sm text-foreground-lighter">No broker admins found</p>
		{:else}
			<div class="flex flex-col gap-2">
				{#each brokerAdmins as admin (admin.id)}
					<TeamOverviewMemberCard
						name={admin.name}
						email={admin.email}
						roleLabel={admin.roleLabel}
					/>
				{/each}
			</div>
		{/if}
	</section>
</div>
