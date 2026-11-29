import { getBoxdSdk } from './init-boxd-client';

export const setAutoHibernateTimeout = async (id: string, seconds: number): Promise<void> => {
	await getBoxdSdk().machines.setAutoHibernateTimeout(id, seconds);
};
