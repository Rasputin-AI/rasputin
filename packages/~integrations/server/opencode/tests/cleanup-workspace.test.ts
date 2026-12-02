import { beforeEach, expect, mock, test } from 'bun:test';
import { resolve } from 'node:path';
import type { ConversationArtifacts } from '~db/schemas';

const actions: string[] = [];
const artifacts: ConversationArtifacts = {
	report: null,
	fix: { version: 1, base_sha: 'deploy-sha', patch: 'final patch' },
};
const persistTurn = mock(async () => false);
const readArtifacts = mock(async () => {
	actions.push('read');
	return artifacts;
});
const saveArtifacts = mock(async () => {
	actions.push('save');
});
const deleteMachine = mock(async () => {
	actions.push('delete');
});
const settleSandboxUsage = mock(async () => {
	actions.push('settle');
	return true;
});

mock.module(
	resolve(import.meta.dir, '../../../../~db/services/conversations-service/index.ts'),
	() => ({ Conversations: { saveArtifacts } }),
);
mock.module('../../boxd/boxd', () => ({
	Boxd: {
		getMachine: async () => ({ id: 'machine' }),
		deleteMachine,
		settleSandboxUsage,
	},
}));
mock.module('../opencode-client', () => ({
	OpenCodeClient: {
		create: async () => ({
			abort: async () => actions.push('abort'),
			getMessages: async () => [],
		}),
	},
}));
mock.module('../lib/persist-turn', () => ({ persistTurn }));
mock.module('../lib/read-conversation-artifacts', () => ({
	readConversationArtifacts: readArtifacts,
}));

const { deleteWorkspace } = await import('../lib/delete-workspace');
const workspace = {
	id: 'conversation',
	boxd_machine_id: 'machine',
	opencode_server_url: 'https://workspace.example',
	opencode_session_id: 'session',
	release: 'deploy-sha',
};

beforeEach(() => {
	actions.length = 0;
	persistTurn.mockReset();
	persistTurn.mockImplementation(async () => false);
	readArtifacts.mockReset();
	readArtifacts.mockImplementation(async () => {
		actions.push('read');
		return artifacts;
	});
	saveArtifacts.mockReset();
	saveArtifacts.mockImplementation(async () => {
		actions.push('save');
	});
	deleteMachine.mockClear();
	settleSandboxUsage.mockClear();
	settleSandboxUsage.mockImplementation(async () => {
		actions.push('settle');
		return true;
	});
});

test('cleanup saves remaining outputs even after the turn has already completed', async () => {
	await deleteWorkspace(workspace, 'context');
	expect(actions).toEqual(['abort', 'read', 'save', 'delete', 'settle']);
	expect(readArtifacts).toHaveBeenCalledWith('machine', 'deploy-sha');
	expect(saveArtifacts).toHaveBeenCalledWith('conversation', artifacts);
});

test('an active turn saves its outputs without a second artifact read', async () => {
	persistTurn.mockImplementation(async () => true);
	await deleteWorkspace(workspace, 'context');
	expect(deleteMachine).toHaveBeenCalledTimes(1);
	expect(saveArtifacts).not.toHaveBeenCalled();
	expect(readArtifacts).not.toHaveBeenCalled();
});

test.each([
	'read',
	'save',
] as const)('a failed output %s prevents workspace deletion', async (step) => {
	const fail = async () => {
		throw new Error('Persistence unavailable');
	};
	if (step === 'read') readArtifacts.mockImplementation(fail);
	else saveArtifacts.mockImplementation(fail);

	await expect(deleteWorkspace(workspace, 'context')).rejects.toThrow('Persistence unavailable');
	expect(deleteMachine).not.toHaveBeenCalled();
});

test('explicit project deletion can discard the workspace with its history', async () => {
	await deleteWorkspace(workspace, 'context', false);
	expect(deleteMachine).toHaveBeenCalledTimes(1);
	expect(persistTurn).not.toHaveBeenCalled();
	expect(readArtifacts).not.toHaveBeenCalled();
});

test('incomplete sandbox settlement deletes the machine but keeps the workspace', async () => {
	settleSandboxUsage.mockImplementation(async () => {
		actions.push('settle');
		return false;
	});

	await expect(deleteWorkspace(workspace, 'context')).rejects.toThrow(
		'Sandbox usage settlement failed',
	);
	expect(actions).toEqual(['abort', 'read', 'save', 'delete', 'settle']);
	expect(deleteMachine).toHaveBeenCalledTimes(1);
});
