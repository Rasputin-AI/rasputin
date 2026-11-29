import { writable } from 'svelte/store';
import { type Environment, environmentSchema } from '~db/schemas/schema-primitives';

const STORAGE_KEY = 'dashboard-environment';
const DEFAULT_ENVIRONMENT: Environment = 'production';

const readStoredEnvironment = (): Environment => {
	try {
		if (typeof localStorage === 'undefined') return DEFAULT_ENVIRONMENT;
		const parsed = environmentSchema.safeParse(localStorage.getItem(STORAGE_KEY));
		return parsed.success ? parsed.data : DEFAULT_ENVIRONMENT;
	} catch {
		return DEFAULT_ENVIRONMENT;
	}
};

const persistEnvironment = (environment: Environment) => {
	try {
		localStorage.setItem(STORAGE_KEY, environment);
	} catch {
		// localStorage unavailable
	}
};

const { subscribe, set } = writable<Environment>(readStoredEnvironment());

export const selectedEnvironment = {
	subscribe,
	set: (environment: Environment) => {
		persistEnvironment(environment);
		set(environment);
	},
};
