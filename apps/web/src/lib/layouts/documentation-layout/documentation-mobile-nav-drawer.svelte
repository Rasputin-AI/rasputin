<script lang="ts">
	import { user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { LogoutSvg } from '~ui/lib/assets';
	import { Button, Drawer } from '~ui/lib/components';
	import DocumentationNavbar from './documentation-navbar.svelte';

	interface Props {
		open: boolean;
		onClose: () => void;
	}

	let { open, onClose }: Props = $props();
</script>

<Drawer {open} {onClose} side="left" title="Documentation">
	<DocumentationNavbar class="min-w-0 shrink border-r-0 px-0! py-0!" onNavigate={onClose} />

	{#snippet footer()}
		{#if $user}
			<div class="flex flex-col gap-3">
				<span class="truncate text-sm font-medium text-foreground-default">
					{$user.email}
				</span>
				<Button sm onclick={() => user.logout()}>
					{#snippet icon()}
						<LogoutSvg />
					{/snippet}
					Logout
				</Button>
			</div>
		{:else}
			<div class="flex gap-2">
				<a class="contents" href={ROUTES.web.auth}>
					<Button sm class="w-full">Sign in</Button>
				</a>
				<a class="contents" href="{ROUTES.web.auth}?mode=sign-up">
					<Button sm primary class="w-full">Sign up</Button>
				</a>
			</div>
		{/if}
	{/snippet}
</Drawer>
