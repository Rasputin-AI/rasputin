import { writable } from 'svelte/store';
import { uuidv7 } from 'uuidv7';
import type { Modal, ModalStore } from './types';

const createModalStore = () => {
	const { subscribe, update } = writable<ModalStore>([]);

	const handleEscapeKey = (e: KeyboardEvent) => {
		if (e.key !== 'Escape') return;
		update((store) => {
			if (store.length === 0) return store;

			const topModal = store[store.length - 1];

			if (!topModal.ignoreClickOutside) {
				return store.slice(0, -1);
			}

			return store;
		});
	};

	if (typeof window !== 'undefined') {
		window.addEventListener('keydown', handleEscapeKey);
	}

	return {
		subscribe,
		show: <TComponent>(modal: Modal<TComponent>) => {
			update((store) => {
				const id = modal.id ?? uuidv7();
				return [...store, { ...modal, id } as unknown as Modal];
			});
		},
		close: () => {
			update((store) => {
				if (store.length === 0) return store;
				return store.slice(0, -1);
			});
		},
		closeAll: () => {
			let modalsClosed = 0;

			update((store) => {
				modalsClosed = store.length;
				return [];
			});

			return { modalsClosed };
		},
		edit: (args: Omit<Modal, 'component' | 'componentProps'>) =>
			update((store) => {
				if (store.length === 0) return store;

				const newStore = [...store];
				const currentModal = store[store.length - 1];

				newStore[newStore.length - 1] = {
					...currentModal,
					...args,
				};

				return newStore;
			}),
	};
};

export const modals = createModalStore();
