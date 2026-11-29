<script lang="ts">
	import dayjs from 'dayjs';
	import type { InvitationStatus } from '~core/data-types';

	type InvitationStatusPillDisplayStatus = InvitationStatus | 'expired';

	interface Props {
		status: InvitationStatus;
		expiresAt?: Date | string | null;
	}

	let { status, expiresAt = null }: Props = $props();

	const displayStatus = $derived.by((): InvitationStatusPillDisplayStatus => {
		if (status === 'pending' && expiresAt && dayjs(expiresAt).isBefore(dayjs())) {
			return 'expired';
		}

		return status;
	});

	const statusConfig: Record<InvitationStatusPillDisplayStatus, { label: string; class: string }> =
		{
			accepted: {
				label: 'Accepted',
				class: 'border-pill-success-border bg-pill-success-bg text-pill-success-fg',
			},
			rejected: {
				label: 'Rejected',
				class: 'border-pill-error-border bg-pill-error-bg text-pill-error-fg',
			},
			pending: {
				label: 'Pending',
				class: 'border-pill-warning-border bg-pill-warning-bg text-pill-warning-fg',
			},
			canceled: {
				label: 'Canceled',
				class: 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg',
			},
			expired: {
				label: 'Expired',
				class: 'border-pill-error-border bg-pill-error-bg text-pill-error-fg',
			},
		};

	const config = $derived(statusConfig[displayStatus]);
</script>

<span
	class={[
		'inline-flex items-center rounded-pill border px-2 py-0.5 text-xs font-medium',
		config.class
	].join(' ')}
>
	{config.label}
</span>
