import { sleep } from '~utils/async';

export const waitForArtifact = async <T extends { status: string }>(
	label: string,
	read: () => Promise<T>,
	timeoutMs: number,
): Promise<T> => {
	const deadline = Date.now() + timeoutMs;

	while (Date.now() < deadline) {
		const artifact = await read();
		if (artifact.status === 'ready') return artifact;
		if (artifact.status === 'failed') throw new Error(`${label} failed`);
		await sleep(0.5);
	}

	throw new Error(`${label} timed out after ${timeoutMs}ms`);
};
