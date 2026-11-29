import { rasputin } from './rasputin-worker';

export const runJobWithRasputinScope = async <T>(
	name: string,
	work: () => T | Promise<T>,
	kind: 'job' | 'scheduled' | 'custom',
): Promise<T> => {
	const scope = rasputin.execution.createScope({
		kind,
		name,
	});

	try {
		return await scope.run(work);
	} catch (error) {
		const observation = scope.observeError(error);
		rasputin.captureException(error, { observation });
		throw error;
	} finally {
		scope.finish();
	}
};
