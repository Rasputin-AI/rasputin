<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import type { ToolkitCapabilities, ToolkitCatalogItem } from '~core/data-types';
	import { ChevronRightSvg, LoadingSpinnerSvg, PlugConnectedSvg } from '~ui/lib/assets';
	import { Button, Input, ModalLayout } from '~ui/lib/components';
	import { fetchToolkitTools, startToolkitConnect } from '../lib';

	interface Props {
		toolkit: ToolkitCatalogItem;
		onClose: () => void;
	}

	let { toolkit }: Props = $props();

	let displayName = $state(untrack(() => toolkit.name));
	let connecting = $state(false);
	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let capabilities = $state<ToolkitCapabilities | null>(null);

	const canConnect = $derived(displayName.trim().length > 0);

	const connect = async () => {
		if (connecting || !canConnect) return;
		connecting = true;

		try {
			await startToolkitConnect(
				toolkit.slug,
				displayName.trim(),
				`${page.url.pathname}${page.url.search}`,
			);
		} finally {
			connecting = false;
		}
	};

	onMount(async () => {
		try {
			capabilities = await fetchToolkitTools(toolkit.slug);
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Failed to load integration tools';
		} finally {
			loading = false;
		}
	});
</script>

<ModalLayout>
	<div class="flex flex-col gap-4">
		<Input
			label="Name"
			name="displayName"
			bind:value={displayName}
			maxlength={80}
			autocomplete="off"
			disabled={connecting}
		/>

		{#if loading}
			<div class="flex items-center gap-2 text-sm text-foreground-light">
				<LoadingSpinnerSvg />
				<span>Loading tools…</span>
			</div>
		{:else if errorMessage}
			<p class="text-sm text-error" role="alert">{errorMessage}</p>
		{:else if capabilities}
			<div class="flex flex-col gap-1">
				<div
					class="flex items-center justify-between py-1 text-xs font-medium tracking-wide text-foreground-lighter uppercase"
				>
					<span>What the agent can do</span>
					<span>{capabilities.total}</span>
				</div>

				{#if capabilities.groups.length === 0}
					<p class="py-3 text-sm text-foreground-lighter">No tools listed for this integration</p>
				{:else}
					<div>
						{#each capabilities.groups as group (group.name)}
							<details class="group border-b border-border-default last:border-b-0">
								<summary
									class="flex cursor-pointer list-none items-center gap-2 py-3 text-sm font-medium text-foreground-default [&::-webkit-details-marker]:hidden"
								>
									<ChevronRightSvg
										class="size-4 shrink-0 text-foreground-lighter transition-transform group-open:rotate-90"
									/>
									<span class="flex-1">{group.name}</span>
									<span class="text-foreground-lighter">{group.tools.length}</span>
								</summary>
								<ul>
									{#each group.tools as tool, toolIndex (`${group.name}-${toolIndex}`)}
										<li class="border-t border-border-default py-3">
											<p class="text-sm font-medium text-foreground-default">{tool.name}</p>
											{#if tool.description}
												<p class="mt-0.5 text-xs leading-body text-foreground-lighter">
													{tool.description}
												</p>
											{/if}
										</li>
									{/each}
								</ul>
							</details>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	{#snippet footer()}
		<div class="flex justify-end">
			<Button
				primary
				onclick={connect}
				loading={connecting}
				disabled={connecting || !canConnect}
			>
				{#snippet icon()}
					<PlugConnectedSvg />
				{/snippet}
				Connect
			</Button>
		</div>
	{/snippet}
</ModalLayout>
