import { NotFoundError } from '@boxd-sh/sdk';
import { findMachine } from './find-machine';
import { getBoxdSdk } from './init-boxd-client';

export const hibernateMachine = async (id: string): Promise<void> => {
	const machine = await findMachine(id);
	if (
		!machine ||
		machine.status === 'hibernated' ||
		machine.status === 'stopped' ||
		machine.status === 'destroyed' ||
		machine.status === 'failed'
	) {
		return;
	}

	try {
		await getBoxdSdk().machines.hibernate(id);
	} catch (error) {
		if (error instanceof NotFoundError) return;
		throw error;
	}
};
