import type { Component } from 'svelte';

type InferComponentProps<TComponent> =
	TComponent extends Component<infer Props, Record<string, unknown>, string> ? Props : never;

type ModalContentProps<TComponent> = Omit<
	InferComponentProps<TComponent>,
	keyof ModalInjectedProps
>;

type ModalContentPropsArg<TComponent> = keyof ModalContentProps<TComponent> extends never
	? { componentProps?: ModalContentProps<TComponent> }
	: { componentProps: ModalContentProps<TComponent> };

/** Props injected by the modal shell into every modal content component. */
export interface ModalInjectedProps {
	onClose: () => void;
}

export type Modal<TComponent = Component<Record<string, unknown>>> = {
	id?: string;
	title: string;
	subtitle?: string;
	logoUrl?: string | null;
	component: TComponent;
	onModalClose?: () => void;
	ignoreClickOutside?: boolean;
	hideCloseIcon?: boolean;
	hideOverflow?: boolean;
	className?: string;
} & ModalContentPropsArg<TComponent>;

export type ModalStore = Modal[];
