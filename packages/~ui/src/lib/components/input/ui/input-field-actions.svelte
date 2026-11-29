<script lang="ts">
	import { CheckSvg, CopySvg, EyeCrossSvg, EyeSvg } from '../../../assets';
	import { toasts } from '../../../toasts';

	type Props = {
		value: string;
		revealable: boolean;
		copyable: boolean;
		revealed: boolean;
		disabled?: boolean | null;
		actionButtonsClass: string;
		actionButtonClass: string;
		actionIconClass: string;
		onToggleReveal: () => void;
	};

	let {
		value,
		revealable,
		copyable,
		revealed,
		disabled,
		actionButtonsClass,
		actionButtonClass,
		actionIconClass,
		onToggleReveal,
	}: Props = $props();

	let copied = $state(false);
	let copyTimeout: ReturnType<typeof setTimeout> | undefined;

	const copyValue = async () => {
		if (!value) return;
		await navigator.clipboard.writeText(value);
		toasts.success('Copied to clipboard');
		copied = true;
		clearTimeout(copyTimeout);
		copyTimeout = setTimeout(() => {
			copied = false;
		}, 2000);
	};
</script>

{#if copyable || revealable}
	<div class={actionButtonsClass}>
		{#if copyable}
			<button
				type="button"
				class={actionButtonClass}
				onclick={copyValue}
				{disabled}
				aria-label={copied ? 'Copied' : 'Copy value'}
			>
				{#if copied}
					<CheckSvg class={actionIconClass} />
				{:else}
					<CopySvg class={actionIconClass} />
				{/if}
			</button>
		{/if}
		{#if revealable}
			<button
				type="button"
				class={actionButtonClass}
				onclick={onToggleReveal}
				{disabled}
				aria-pressed={revealed}
				aria-label={revealed ? 'Hide value' : 'Show value'}
			>
				{#if revealed}
					<EyeCrossSvg class={actionIconClass} />
				{:else}
					<EyeSvg class={actionIconClass} />
				{/if}
			</button>
		{/if}
	</div>
{/if}
