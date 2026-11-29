<script lang="ts">
	import { USAGE_TOPUP } from '~core/constants';
	import { ModalFooterActions, ModalLayout, NumberInput } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { formatUsd } from '~utils/currency';
	import { createUsageTopup } from '../lib/create-usage-topup';
	import { creditCheckoutPreview } from '../lib/credit-checkout-preview';

	interface Props {
		onClose: () => void;
	}

	let { onClose }: Props = $props();

	const formId = 'add-usage-form';

	let creditUsd = $state(USAGE_TOPUP.minCreditUsd);
	let submitting = $state(false);

	const belowMin = $derived(creditUsd < USAGE_TOPUP.minCreditUsd);
	const preview = $derived(creditCheckoutPreview(creditUsd));

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		if (belowMin || submitting) return;

		submitting = true;
		try {
			const result = await createUsageTopup(creditUsd);
			if (result.errorMessage) {
				toasts.error(result.errorMessage);
				return;
			}

			if (result.url) {
				window.location.assign(result.url);
				return;
			}
		} finally {
			submitting = false;
		}
	};
</script>

<form id={formId} class="contents" onsubmit={handleSubmit} novalidate>
	<ModalLayout>
		<NumberInput
			label="Amount (USD)"
			name="creditUsd"
			min={USAGE_TOPUP.minCreditUsd}
			fallback={USAGE_TOPUP.minCreditUsd}
			bind:value={creditUsd}
			disabled={submitting}
		/>

		<div class="rounded-md border border-border-default bg-background-surface-100 p-3 text-sm">
			<p class="flex justify-between gap-4 text-foreground-light">
				<span>Credits</span>
				<span class="tabular-nums text-foreground-default">{formatUsd(preview.creditUsd)}</span>
			</p>
			<p class="mt-1 flex justify-between gap-4 text-foreground-light">
				<span>Card processing fee</span>
				<span class="tabular-nums text-foreground-default">{formatUsd(preview.feeUsd)}</span>
			</p>
			<p class="mt-2 flex justify-between gap-4 font-medium text-foreground-default">
				<span>You pay</span>
				<span class="tabular-nums">{formatUsd(preview.chargeUsd)}</span>
			</p>
		</div>

		<p class="text-sm text-foreground-light">
			The amount you enter is credited in full; a card processing fee is added at checkout.
		</p>

		{#snippet footer()}
			<ModalFooterActions
				{onClose}
				submitLabel="Continue to checkout"
				submitForm={formId}
				submitDisabled={belowMin || submitting}
				submitLoading={submitting}
			/>
		{/snippet}
	</ModalLayout>
</form>
