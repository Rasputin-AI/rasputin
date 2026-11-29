<script lang="ts">
	import { Input } from '~ui/lib/components';

	interface Props {
		title: string;
		description: string;
		logoSrc: string;
		label: string;
		name: string;
		placeholder: string;
		hint: string;
		disabled: boolean;
		value: string;
	}

	let {
		title,
		description,
		logoSrc,
		label,
		name,
		placeholder,
		hint,
		disabled,
		value = $bindable(),
	}: Props = $props();
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-start gap-3">
		<img src={logoSrc} alt="" class="size-6 mt-1" aria-hidden="true" />
		<div>
			<p class="font-medium text-foreground-default">{title}</p>
			<p class="text-sm text-foreground-lighter">{description}</p>
		</div>
	</div>
	<Input {label} {name} {placeholder} {hint} bind:value {disabled} />
</div>
