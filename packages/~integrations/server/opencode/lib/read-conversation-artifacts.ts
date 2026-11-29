import { type ConversationArtifacts, investigationResultSchema } from '~db/schemas';
import { Boxd } from '../../boxd/boxd';
import { readInvestigationPatch } from './read-investigation-patch';

export const readConversationArtifacts = async (
	machineId: string,
	baseSha: string,
): Promise<ConversationArtifacts> => {
	const [file, patch] = await Promise.all([
		Boxd.execMachine(machineId, { cwd: '/repo', command: ['cat', '.rasputin/result.json'] }),
		readInvestigationPatch(machineId, baseSha),
	]);

	let report: ConversationArtifacts['report'] = null;
	if (file.success) {
		try {
			const parsed = investigationResultSchema.safeParse(JSON.parse(file.stdout));
			if (parsed.success) report = parsed.data;
		} catch {
			/* Preserve the patch even when the agent has not written a valid report. */
		}
	}

	return { report, fix: { version: 1, patch, base_sha: baseSha } };
};
