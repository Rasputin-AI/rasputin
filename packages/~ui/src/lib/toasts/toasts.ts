import type { Component } from 'svelte';
import { writable } from 'svelte/store';
import { uuidv7 } from 'uuidv7';
import type { Toast, ToastInput, ToastStore } from './types';

const EXIT_ANIMATION_DURATION_MS = 400; // How long the exit animation should take

const timers = new Map<
	string,
	{
		timeoutId: ReturnType<typeof setTimeout>;
		remaining: number;
		start: number;
	}
>();

const clearTimer = (id: string) => {
	const t = timers.get(id);
	if (!t) return;
	clearTimeout(t.timeoutId);
	timers.delete(id);
};

const createToastStore = () => {
	const { subscribe, update } = writable<ToastStore>([]);

	const removeToast = (id: string) => {
		update((store) => {
			const toast = store.find((t) => t.id === id);
			if (!toast) return store;

			toast.onClose?.();
			return store.filter((t) => t.id !== id);
		});
	};

	// Helper function to hide toast (not remove it from the store) so that the exit animation can play
	const hideToast = (id: string) => {
		update((store) => store.map((t) => (t.id === id ? { ...t, visible: false } : t)));
	};

	const runAutoDismiss = (id: string) => {
		timers.delete(id);
		hideToast(id);
		setTimeout(() => {
			removeToast(id);
		}, EXIT_ANIMATION_DURATION_MS);
	};

	const scheduleAutoDismiss = (toast: Toast) => {
		const durationMs = toast.duration * 1000;
		if (durationMs <= 0) return;

		const start = Date.now();
		const timeoutId = setTimeout(() => runAutoDismiss(toast.id), durationMs);

		timers.set(toast.id, { timeoutId, remaining: durationMs, start });
	};

	const add = <TProps extends Record<string, unknown> = Record<string, unknown>>(
		input: ToastInput<TProps>,
	) => {
		const id = uuidv7();
		const toast = { ...input, id, visible: input.visible ?? true } as Toast;

		update((store) => {
			let next = store;

			// Logic for removing any existing toasts in this group (only one visible toast at a time if groupId is provided ofc)
			if (toast.groupId) {
				const toRemove = store.filter((t) => t.groupId === toast.groupId);
				toRemove.forEach((t) => clearTimer(t.id));
				next = store.filter((t) => t.groupId !== toast.groupId);
			}

			return [...next, toast];
		});

		if (toast.duration > 0) scheduleAutoDismiss(toast);

		return id;
	};

	const success = <TProps extends Record<string, unknown> = Record<string, unknown>>(
		titleOrComponent: string | Component<TProps>,
		extras?: Partial<Toast<TProps>>,
	) => {
		return add({
			...(typeof titleOrComponent === 'string'
				? { title: titleOrComponent }
				: { component: titleOrComponent }),
			type: 'success',
			position: extras?.position ?? 'top-center',
			duration: extras?.duration ?? 2,
			...extras,
		});
	};

	const error = <TProps extends Record<string, unknown> = Record<string, unknown>>(
		titleOrComponent: string | Component<TProps>,
		extras?: Partial<Toast<TProps>>,
	) => {
		return add({
			...(typeof titleOrComponent === 'string'
				? { title: titleOrComponent }
				: { component: titleOrComponent }),
			type: 'error',
			position: extras?.position ?? 'top-center',
			duration: extras?.duration ?? 2,
			...extras,
		});
	};

	const loading = <TProps extends Record<string, unknown> = Record<string, unknown>>(
		titleOrComponent: string | Component<TProps>,
		position: Toast['position'] = 'top-center',
	) => {
		return add({
			...(typeof titleOrComponent === 'string'
				? { title: titleOrComponent }
				: { component: titleOrComponent }),
			type: 'loading',
			position,
			duration: 0,
		});
	};

	const custom = <TProps extends Record<string, unknown> = Record<string, unknown>>(
		component: Component<TProps>,
		toastParams?: Omit<ToastInput<TProps>, 'type' | 'component'>,
	) => {
		return add({
			type: 'custom',
			position: toastParams?.position ?? 'top-center',
			duration: toastParams?.duration ?? 5,
			component,
			...toastParams,
		});
	};

	const pause = (id: string) => {
		const t = timers.get(id);
		if (!t) return;

		clearTimeout(t.timeoutId);
		const elapsed = Date.now() - t.start;
		const remaining = Math.max(0, t.remaining - elapsed);
		timers.set(id, { ...t, remaining });
	};

	const resume = (id: string) => {
		const t = timers.get(id);
		if (!t) return;

		if (t.remaining <= 0) {
			runAutoDismiss(id);
			return;
		}

		const start = Date.now();
		const timeoutId = setTimeout(() => runAutoDismiss(id), t.remaining);
		timers.set(id, { timeoutId, remaining: t.remaining, start });
	};

	return {
		subscribe,
		success,
		error,
		custom,
		loading,
		dismiss: (id: string) => {
			clearTimer(id);
			hideToast(id);
			setTimeout(() => {
				removeToast(id);
			}, EXIT_ANIMATION_DURATION_MS);
		},
		pause,
		resume,
		clear: () => {
			timers.forEach((_, id) => clearTimer(id));
			update(() => []);
		},
	};
};

export const toasts = createToastStore();
