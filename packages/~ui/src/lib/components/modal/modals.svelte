<script lang="ts">
	import { modals } from '../../modals';
	import Modal from './modal.svelte';
</script>

{#each $modals as modal, i (modal.id)}
	{@const {
		title,
		subtitle,
		logoUrl,
		component: ModalComponent,
		componentProps,
		onModalClose,
		hideCloseIcon,
		hideOverflow,
		ignoreClickOutside,
		className
	} = modal}
	<Modal
		{title}
		{subtitle}
		{logoUrl}
		isTop={i === $modals.length - 1}
		hideCloseIcon={hideCloseIcon ?? false}
		hideOverflow={hideOverflow ?? false}
		ignoreClickOutside={ignoreClickOutside ?? false}
		class={className ?? ''}
		onClose={() => {
			modals.close();
			onModalClose?.();
		}}
	>
		<ModalComponent
			{...componentProps ?? {}}
			onClose={() => {
				modals.close();
				onModalClose?.();
			}}
		/>
	</Modal>
{/each}
