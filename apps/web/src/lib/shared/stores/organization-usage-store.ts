import { writable } from 'svelte/store';
import { api } from '~api';
import type { OrganizationUsageSchema } from '~core/data-types';

type OrganizationUsageState = {
	loading: boolean;
	data: OrganizationUsageSchema | null;
	errorMessage: string | null;
};

const initialState: OrganizationUsageState = {
	loading: true,
	data: null,
	errorMessage: null,
};

const createOrganizationUsageStore = () => {
	const { subscribe, set, update } = writable<OrganizationUsageState>(initialState);

	const load = async () => {
		update((state) => ({ ...state, loading: true, errorMessage: null }));

		try {
			const { data, error } = await api.organizations.usage.get();

			if (error) {
				set({
					loading: false,
					data: null,
					errorMessage: error.value?.message ?? 'Failed to load billing',
				});
				return;
			}

			if (!data?.payload) {
				set({
					loading: false,
					data: null,
					errorMessage: 'Failed to load billing',
				});
				return;
			}

			set({
				loading: false,
				data: data.payload,
				errorMessage: null,
			});
		} catch (error) {
			set({
				loading: false,
				data: null,
				errorMessage: error instanceof Error ? error.message : 'Failed to load billing',
			});
		}
	};

	const patch = (partial: Partial<OrganizationUsageSchema>) => {
		update((state) => (state.data ? { ...state, data: { ...state.data, ...partial } } : state));
	};

	return { subscribe, load, patch };
};

export const organizationUsage = createOrganizationUsageStore();
