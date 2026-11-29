import { get, writable } from 'svelte/store';
import { api } from '~api';
import type { ProjectContext } from '~core/data-types';

type ProjectContextState = {
	projectId: string | null;
	loading: boolean;
	loaded: boolean;
	githubRepoFullName: string | null;
	latestDeploys: ProjectContext['latest_deploys'];
	errorMessage: string | null;
};

const initialState: ProjectContextState = {
	projectId: null,
	loading: false,
	loaded: false,
	githubRepoFullName: null,
	latestDeploys: [],
	errorMessage: null,
};

const fetchProjectContext = async (projectId: string): Promise<ProjectContext> => {
	const { data, error } = await api.projects({ projectId }).context.get();

	if (error) {
		throw new Error(error.value.message ?? 'Failed to load project context');
	}

	return data.payload;
};

const createProjectContextStore = () => {
	const store = writable<ProjectContextState>(initialState);
	const { subscribe, set, update } = store;

	let requestId = 0;

	const load = async (projectId: string) => {
		const current = get(store);
		if (current.projectId === projectId && (current.loading || current.loaded)) return;

		const request = ++requestId;
		update((state) => ({
			projectId,
			loading: true,
			loaded: false,
			githubRepoFullName: state.projectId === projectId ? state.githubRepoFullName : null,
			latestDeploys: state.projectId === projectId ? state.latestDeploys : [],
			errorMessage: null,
		}));

		try {
			const payload = await fetchProjectContext(projectId);
			if (request !== requestId) return;

			set({
				projectId,
				loading: false,
				loaded: true,
				githubRepoFullName: payload.github_repo_full_name,
				latestDeploys: payload.latest_deploys,
				errorMessage: null,
			});
		} catch (error) {
			if (request !== requestId) return;
			set({
				projectId,
				loading: false,
				loaded: false,
				githubRepoFullName: null,
				latestDeploys: [],
				errorMessage: error instanceof Error ? error.message : 'Failed to load project context',
			});
		}
	};

	const setGithubRepoFullName = (projectId: string, githubRepoFullName: string | null) => {
		update((state) => (state.projectId === projectId ? { ...state, githubRepoFullName } : state));
	};

	const clear = () => {
		requestId += 1;
		set(initialState);
	};

	return { subscribe, load, setGithubRepoFullName, clear };
};

export const projectContext = createProjectContextStore();
