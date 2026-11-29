import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { api } from '~api';
import { ROUTES } from '~core/constants';
import type { UserWithOrganization } from '~core/data-types';
import { authClient } from '../auth';

const createUserStore = () => {
	const userStore = writable<UserWithOrganization | null>(null);
	const { subscribe, set, update } = userStore;

	const initialize = (next: UserWithOrganization | null) => {
		set(next);
	};

	const refresh = async () => {
		const { data, error } = await api.users.me.get();

		if (error) {
			throw new Error('Failed to refresh user');
		}

		set(data.payload);
		return data.payload;
	};

	const logout = async () => {
		await authClient.signOut();
		if (browser) {
			window.location.replace(ROUTES.web.auth);
		}
	};

	return { subscribe, logout, initialize, refresh, update };
};

export const user = createUserStore();
