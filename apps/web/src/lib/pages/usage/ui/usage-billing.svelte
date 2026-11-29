<script lang="ts">
	import type { OrganizationUsageSchema } from '~core/data-types';
	import { CreditCardSvg, FileTextSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import UsageSectionCard from './usage-section-card.svelte';

	interface Props {
		usage: OrganizationUsageSchema;
		portalLoading?: boolean;
		onOpenPortal: () => void;
	}

	let { usage, portalLoading = false, onOpenPortal }: Props = $props();

	const showPortal = $derived(!usage.usageExempt && usage.entitled);
</script>

{#if showPortal}
	<UsageSectionCard title="Billing" description="Invoices, payment methods, and past charges.">
		{#snippet icon()}
			<FileTextSvg class="size-5" />
		{/snippet}
		<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
			<div class="min-w-0">
				<p class="text-base font-medium text-foreground-default">Payment methods & invoices</p>
				<p class="mt-1 text-sm text-foreground-light">
					Update your card, download invoices, and view past payments.
				</p>
			</div>
			{#if usage.canManageBilling}
				<Button sm class="shrink-0 w-fit" loading={portalLoading} onclick={onOpenPortal}>
					{#snippet icon()}
						<CreditCardSvg />
					{/snippet}
					Manage billing
				</Button>
			{:else}
				<p class="text-sm text-foreground-light">Ask an owner or admin to manage billing.</p>
			{/if}
		</div>
	</UsageSectionCard>
{/if}
