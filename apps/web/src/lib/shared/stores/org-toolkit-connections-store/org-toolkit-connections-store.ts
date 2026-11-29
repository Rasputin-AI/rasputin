import { writable } from 'svelte/store';
import type { OrganizationToolkitConnectionSummary } from '~core/data-types';
import { fetchOrgToolkitConnections } from './lib/fetch-org-toolkit-connections';

type OrgToolkitConnectionsState = {
	loading: boolean;
	data: OrganizationToolkitConnectionSummary[] | null;
	errorMessage: string | null;
};

const initialState: OrgToolkitConnectionsState = {
	loading: false,
	data: null,
	errorMessage: null,
};

const createOrgToolkitConnectionsStore = () => {
	const { subscribe, set, update } = writable<OrgToolkitConnectionsState>(initialState);

	const load = async () => {
		update((state) => ({ ...state, loading: true, errorMessage: null }));

		const result = await fetchOrgToolkitConnections();

		if (!result.success) {
			set({
				loading: false,
				data: null,
				errorMessage: result.errorMessage ?? 'Failed to load investigation tools',
			});
			return;
		}

		set({
			loading: false,
			data: result.connections,
			errorMessage: null,
		});
	};

	return { subscribe, load };
};

export const orgToolkitConnections = createOrgToolkitConnectionsStore();
