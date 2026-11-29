import { mkdir, open, readdir, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';

export type WorkspaceTurn = {
	sessionId: string;
	promptId: string;
	startedAt: number;
	state: 'running' | 'pending';
	status?: 'failed' | 'cancelled';
	failure?: string;
};

export const createCompletionOutbox = async (
	directory: string,
	deliver: (turn: WorkspaceTurn) => Promise<boolean>,
) => {
	await mkdir(directory, { recursive: true, mode: 0o700 });
	const turns = new Map<string, WorkspaceTurn>();

	for (const name of await readdir(directory)) {
		if (!name.endsWith('.json')) continue;
		const turn: WorkspaceTurn = JSON.parse(await readFile(join(directory, name), 'utf8'));
		turns.set(turn.promptId, turn);
	}

	const save = async (turn: WorkspaceTurn) => {
		const destination = join(directory, `${turn.promptId}.json`);
		const file = await open(`${destination}.tmp`, 'w', 0o600);
		try {
			await file.writeFile(JSON.stringify(turn));
			await file.sync();
		} finally {
			await file.close();
		}
		await rename(`${destination}.tmp`, destination);
		turns.set(turn.promptId, turn);
	};

	let flushing: Promise<void> | null = null;
	const flush = (): Promise<void> => {
		if (flushing) return flushing;
		flushing = (async () => {
			for (const turn of [...turns.values()]) {
				if (turn.state !== 'pending') continue;
				// A lost response can repeat delivery. Only an API acknowledgment clears the disk record.
				if (!(await deliver(turn))) continue;
				await unlink(join(directory, `${turn.promptId}.json`));
				turns.delete(turn.promptId);
			}
		})().finally(() => {
			flushing = null;
		});
		return flushing;
	};

	return { save, flush, list: () => [...turns.values()] };
};
