<script lang="ts">
	import { page } from '$app/state';
	import { GithubLogo, startGithubConnect } from '$lib/shared/github';
	import type { GithubStatus } from '$lib/shared/github/lib/github-types';
	import { PlugConnectedSvg, SettingsSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';

	interface Props {
		loading: boolean;
		loadingSkeletonCount: number;
		status: GithubStatus | null;
	}

	let { loading, loadingSkeletonCount, status }: Props = $props();

	let connecting = $state<boolean>(false);

	const startConnect = async () => {
		if (connecting) return;
		connecting = true;
		try {
			await startGithubConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};
</script>

<section class="flex flex-col gap-4">
	<div class="flex items-center gap-3">
		<div class="flex size-9 shrink-0 items-center justify-center rounded">
			<GithubLogo class="size-6" />
		</div>
		<div class="min-w-0">
			<h3 class="font-medium text-foreground-default">GitHub</h3>
			<p class="text-sm text-foreground-lighter">Connect repositories from your GitHub accounts</p>
		</div>
	</div>

	{#if loading}
		<div class="flex flex-col gap-3 pl-12">
			{#each Array.from({ length: loadingSkeletonCount }) as _, index (index)}
				<div class="h-9 w-48 animate-pulse rounded-full bg-background-alternative"></div>
			{/each}
		</div>
	{:else if status?.connected}
		<ul class="flex flex-col gap-3 pl-12">
			{#each status.installations as installation (installation.id)}
				<li class="flex min-w-0 items-center gap-3">
					{#if installation.avatar_url}
						<img
							src={installation.avatar_url}
							alt=""
							class="size-8 shrink-0 rounded-full"
						/>
					{:else}
						<div class="flex size-8 shrink-0 items-center justify-center rounded-full bg-background-alternative text-xs font-medium text-foreground-lighter">
							{installation.account_login.slice(0, 2).toUpperCase()}
						</div>
					{/if}
					<div class="min-w-0">
						<p class="truncate text-sm font-medium text-foreground-default">
							{installation.account_login}
						</p>
						<p class="text-xs text-foreground-lighter">{installation.account_type}</p>
					</div>
				</li>
			{/each}
		</ul>
		<div class="pl-12">
			<Button sm onclick={startConnect} loading={connecting}>
				{#snippet icon()}
					<SettingsSvg />
				{/snippet}
				Configure
			</Button>
		</div>
	{:else}
		<div class="pl-12">
			<Button sm onclick={startConnect} loading={connecting}>
				{#snippet icon()}
					<PlugConnectedSvg />
				{/snippet}
				Connect GitHub
			</Button>
		</div>
	{/if}
</section>
