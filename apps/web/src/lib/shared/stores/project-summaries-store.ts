import { writable } from 'svelte/store';
import { api } from '~api';

export type ProjectSummary = {
	id: string;
	name: string;
};

type ProjectSummariesState = {
	loading: boolean;
	projects: ProjectSummary[];
};

const initialState: ProjectSummariesState = {
	loading: true,
	projects: [],
};

const fetchProjectSummaries = async (): Promise<ProjectSummary[]> => {
	const { data, error } = await api.projects.get({
		query: { summary: true },
	});

	if (error) {
		return [];
	}

	return data.payload.map((project) => ({ id: project.id, name: project.name }));
};

const createProjectSummariesStore = () => {
	const { subscribe, set, update } = writable<ProjectSummariesState>(initialState);

	const load = async () => {
		update((state) => ({ ...state, loading: true }));
		const projects = await fetchProjectSummaries();
		set({ loading: false, projects });
	};

	const add = (project: ProjectSummary) => {
		update((state) => ({
			...state,
			projects: state.projects.some((item) => item.id === project.id)
				? state.projects
				: [...state.projects, project],
		}));
	};

	const remove = (projectId: string) => {
		update((state) => ({
			...state,
			projects: state.projects.filter((project) => project.id !== projectId),
		}));
	};

	return { subscribe, load, add, remove };
};

export const projectSummaries = createProjectSummariesStore();
