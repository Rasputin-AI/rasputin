import type { Component } from 'svelte';

export type Toast<TProps extends Record<string, unknown> = Record<string, unknown>> = {
	id: string;
	title?: string;
	type: 'success' | 'error' | 'warning' | 'info' | 'loading' | 'custom';
	duration: number;
	groupId?: string;
	position:
		| 'top-right'
		| 'top-center'
		| 'top-left'
		| 'bottom-right'
		| 'bottom-center'
		| 'bottom-left';
	action?: {
		label: string;
		onClick: () => void;
	};
	onClose?: () => void;
	visible?: boolean;
	pauseOnHover?: boolean;
	/**
	 * Extra distance in px from the relevant screen edge, added on top of the
	 * default stacking offset. For `top-*` positions, pushes the toast down;
	 * for `bottom-*`, pushes it up.
	 */
	edgeInsetExtraPx?: number;
	component?: Component<TProps>;
	componentProps?: TProps;
};

export type ToastInput<TProps extends Record<string, unknown> = Record<string, unknown>> = Omit<
	Toast<TProps>,
	'id'
>;

export type ToastStore = Toast[];
