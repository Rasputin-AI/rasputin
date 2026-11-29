<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly, scale, type TransitionConfig } from 'svelte/transition';
	import { getPlatformInfo } from '~utils/platform-info';
	import { getNameInitials } from '~utils/string';
	import { XSvg } from '../../assets';

	interface Props {
		title: string;
		subtitle?: string;
		logoUrl?: string | null;
		onClose: () => void;
		ignoreClickOutside?: boolean;
		hideCloseIcon?: boolean;
		hideOverflow?: boolean;
		class?: string;
		isTop?: boolean;
		children: Snippet;
	}

	let {
		title,
		subtitle,
		logoUrl,
		onClose,
		ignoreClickOutside = false,
		hideCloseIcon = false,
		hideOverflow = false,
		class: className = '',
		isTop = true,
		children,
	}: Props = $props();

	const { isMobile } = getPlatformInfo();

	let logoFailed = $state(false);

	const showLogo = $derived(Boolean(logoUrl) && !logoFailed);
	const hasCustomMaxWidth = $derived(/\bmax-w-/.test(className));

	const panelTransitionIn = (node: Element): TransitionConfig =>
		isMobile ? fly(node, { y: '100%', duration: 250 }) : scale(node, { start: 0.9, duration: 150 });

	const panelTransitionOut = (node: Element): TransitionConfig =>
		isMobile ? fly(node, { y: '100%', duration: 200 }) : scale(node, { start: 0.9, duration: 150 });

	const handleBackdropClick = (e: MouseEvent) => {
		if (e.target !== e.currentTarget) return;
		if (!ignoreClickOutside) onClose();
	};

	$effect(() => {
		if (!isTop) return;

		document.body.style.overflowY = 'hidden';
		(document.activeElement as HTMLElement | null)?.blur();

		return () => {
			document.body.style.removeProperty('overflow-y');
		};
	});
</script>

<div
	class="fixed inset-0 z-200 overflow-hidden"
	in:fade={{ duration: 150 }}
	out:fade={{ duration: 150 }}
	role="presentation"
>
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="absolute inset-0 flex items-start justify-center overflow-y-auto bg-black/40 p-6 backdrop-blur-xs xs:items-end xs:p-0"
		onclick={handleBackdropClick}
	>
		<div
			class={[
				'relative z-1 flex max-h-[min(90dvh,100%)] w-full flex-col overflow-hidden rounded-xl border border-border-default bg-background-default text-foreground-default shadow-focus',
				!hasCustomMaxWidth && 'max-w-lg',
				'xs:max-h-[90dvh] xs:max-w-none xs:rounded-b-none xs:rounded-t-xl xs:border-x-0 xs:border-t',
				hideOverflow && 'overflow-hidden',
				className
			]
				.filter(Boolean)
				.join(' ')}
			role="dialog"
			aria-modal="true"
			aria-labelledby="modal-title"
			aria-describedby={subtitle ? 'modal-subtitle' : undefined}
			in:panelTransitionIn
			out:panelTransitionOut
		>
			<header class="shrink-0 border-b border-border-default px-5 py-4">
				<div class="flex items-start gap-3">
					{#if logoUrl}
						<div
							class="flex size-10 shrink-0 items-center justify-center rounded-md bg-background-alternative"
						>
							{#if showLogo}
								<img
									src={logoUrl}
									alt=""
									class="size-6 object-contain"
									onerror={() => (logoFailed = true)}
								/>
							{:else}
								<span class="text-xs font-medium text-foreground-lighter"
									>{getNameInitials(title)}</span
								>
							{/if}
						</div>
					{/if}
					<div class="min-w-0 flex-1">
						<h2
							id="modal-title"
							class="text-base leading-tight font-medium text-foreground-default"
						>
							{title}
						</h2>
						{#if subtitle}
							<p id="modal-subtitle" class="mt-1 text-sm leading-body text-foreground-light">
								{subtitle}
							</p>
						{/if}
					</div>
					{#if !hideCloseIcon}
						<button
							type="button"
							class="-m-2 flex shrink-0 cursor-pointer items-center justify-center p-2 text-foreground-light transition-colors hover:text-foreground-default"
							aria-label="Close"
							onclick={onClose}
						>
							<XSvg class="size-4" />
						</button>
					{/if}
				</div>
			</header>

			{@render children()}
		</div>
	</div>
</div>
