import { createContext } from 'svelte';
import type { ProjectSchema } from '~db/schemas';

export const [getDashboardProject, setDashboardProject] =
	createContext<() => ProjectSchema | null>();
