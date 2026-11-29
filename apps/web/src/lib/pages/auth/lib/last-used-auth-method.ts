export type LastUsedAuthMethod = 'google' | 'email';

const STORAGE_KEY = 'last-used-auth-method';

export const readLastUsedAuthMethod = (): LastUsedAuthMethod | null => {
	try {
		if (typeof localStorage === 'undefined') return null;
		const value = localStorage.getItem(STORAGE_KEY);
		return value === 'google' || value === 'email' ? value : null;
	} catch {
		return null;
	}
};

export const persistLastUsedAuthMethod = (method: LastUsedAuthMethod) => {
	try {
		localStorage.setItem(STORAGE_KEY, method);
	} catch {
		// localStorage unavailable
	}
};
