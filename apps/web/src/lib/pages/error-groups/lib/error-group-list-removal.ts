import { createContext } from 'svelte';

export const [getErrorGroupListRemoval, setErrorGroupListRemoval] =
	createContext<(errorGroupId: string) => void>();
