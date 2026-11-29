type Size = 'sm' | 'md' | 'default';

export function resolveInputSize(sm: boolean, md: boolean): Size {
	return sm ? 'sm' : md ? 'md' : 'default';
}

export function getInputFieldClasses(opts: {
	size: Size;
	prefix: boolean;
	revealable: boolean;
	copyable: boolean;
}) {
	const { size, prefix, revealable, copyable } = opts;
	const hasRightAction = revealable || copyable;

	const rightPadding =
		revealable && copyable
			? { sm: 'pr-16', md: 'pr-18', default: 'pr-20' }[size]
			: hasRightAction
				? { sm: 'pr-9', md: 'pr-10', default: 'pr-11' }[size]
				: { sm: 'pr-2.5', md: 'pr-2.5', default: 'pr-3' }[size];

	const fieldPadding = prefix
		? {
				sm: `py-1 pl-8 ${rightPadding} text-xs`,
				md: `py-1.5 pl-8 ${rightPadding} text-sm`,
				default: `py-2 pl-9 ${rightPadding} text-sm`,
			}[size]
		: {
				sm: `py-1 pl-2.5 ${rightPadding} text-xs`,
				md: `py-1.5 pl-2.5 ${rightPadding} text-sm`,
				default: `py-2 pl-3 ${rightPadding} text-sm`,
			}[size];

	const actionButtonClass = [
		'flex shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-lighter transition-colors hover:bg-background-overlay-hover hover:text-foreground-light focus:outline-none disabled:pointer-events-none disabled:opacity-50',
		{ sm: 'size-7', md: 'size-7', default: 'size-8' }[size],
	].join(' ');

	const actionButtonsClass = [
		'absolute inset-y-1 right-1 flex items-center',
		{ sm: 'gap-0.5', md: 'gap-0.5', default: 'gap-1' }[size],
	].join(' ');

	const actionIconClass = {
		sm: 'size-4 shrink-0',
		md: 'size-4 shrink-0',
		default: 'size-5 shrink-0',
	}[size];

	const prefixIconClass = { sm: 'left-2.5', md: 'left-2.5', default: 'left-3' }[size];

	const overlayInsetClass = prefix
		? { sm: 'left-8', md: 'left-8', default: 'left-9' }[size]
		: { sm: 'left-2.5', md: 'left-2.5', default: 'left-3' }[size];

	const overlayTextClass = {
		sm: 'text-xs',
		md: 'text-sm',
		default: 'text-sm',
	}[size];

	return {
		fieldPadding,
		actionButtonClass,
		actionButtonsClass,
		actionIconClass,
		prefixIconClass,
		overlayInsetClass,
		overlayTextClass,
	};
}
