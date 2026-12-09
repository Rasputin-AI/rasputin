import { expect, mock, test } from 'bun:test';
import { plugin } from 'bun';
import { compileModule } from 'svelte/compiler';
import type { InvestigationDetailSchema, InvestigationSessionSchema } from '~core/data-types';
import type { watchInvestigationSession } from '../watch-investigation-session';
import { message } from './conversation-fixtures';

// Exercise the real rune-backed state without starting a browser or a server.
const transpiler = new Bun.Transpiler({ loader: 'ts' });
const scope = { projectId: 'project', errorGroupId: 'error-group' };
plugin({
	name: 'investigation-runes',
	setup(build) {
		build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => ({
			contents: compileModule(transpiler.transformSync(await Bun.file(path).text()), {
				filename: path,
				generate: 'client',
			}).js.code,
			loader: 'js',
		}));
	},
});

test('completion refreshes metadata once from SSE without fetching the session again', async () => {
	let investigation = {
		id: 'live-investigation',
		status: 'running',
		project_id: scope.projectId,
		error_group: { id: scope.errorGroupId, resolution_state: 'unresolved' },
	} as unknown as InvestigationDetailSchema;
	const busy: InvestigationSessionSchema = {
		conversationId: 'conversation',
		messages: [{ ...message('reply'), status: 'running' }],
		revisions: [],
		before: null,
		workspaceReady: true,
		status: { type: 'busy' },
		readOnly: false,
		canSendMessage: false,
	};
	const fetchMetadata = mock(async () => ({ success: true, investigation }));
	const fetchSession = mock(async () => ({ session: busy, message: '' }));
	const fetchChanges = mock(async () => ({ data: { payload: { patch: '' } }, error: null }));
	let listener!: Parameters<typeof watchInvestigationSession>[0];

	mock.module('../fetch-investigation', () => ({ fetchInvestigation: fetchMetadata }));
	mock.module('../investigation-session', () => ({
		fetchInvestigationSession: fetchSession,
		sendInvestigationMessage: async () => ({ ok: true }),
		stopInvestigationTurn: async () => {},
	}));
	mock.module('../watch-investigation-session', () => ({
		watchInvestigationSession: (callbacks: typeof listener) => {
			listener = callbacks;
			return () => {};
		},
	}));
	mock.module('~api', () => ({
		api: {
			investigations: () => ({
				changes: { get: fetchChanges },
			}),
		},
	}));

	const { createInvestigationPage } = await import('../investigation-page.svelte');
	const page = createInvestigationPage(investigation.id, scope);
	try {
		await page.load();
		await Promise.resolve();
		expect(fetchMetadata).toHaveBeenCalledTimes(1);
		expect(fetchSession).toHaveBeenCalledTimes(1);
		expect(fetchChanges).toHaveBeenCalledTimes(1);
		expect(page.conversation?.isLiveMessage('reply')).toBe(true);

		investigation = { ...investigation, status: 'completed' };
		listener.onEvent({
			type: 'session.snapshot',
			properties: { ...busy, status: { type: 'idle' }, canSendMessage: true },
		});
		listener.onIdle();
		await Promise.resolve();
		await Promise.resolve();

		expect(fetchSession).toHaveBeenCalledTimes(1);
		expect(fetchMetadata).toHaveBeenCalledTimes(2);
		expect(fetchChanges).toHaveBeenCalledTimes(2);
		expect(page.investigation?.status).toBe('completed');
	} finally {
		page.dispose();
	}
});

test('opening a completed investigation fetches each resource once', async () => {
	const investigation = {
		id: 'investigation',
		status: 'completed',
		project_id: scope.projectId,
		error_group: { id: scope.errorGroupId, resolution_state: 'unresolved' },
	} as unknown as InvestigationDetailSchema;
	const fetchMetadata = mock(async () => ({ success: true, investigation }));
	const fetchSession = mock(async () => ({
		session: {
			conversationId: 'conversation',
			messages: [],
			revisions: [],
			before: null,
			workspaceReady: true,
			status: { type: 'idle' },
			readOnly: false,
			canSendMessage: true,
		},
		message: '',
	}));
	const fetchChanges = mock(async () => ({ data: { payload: { patch: '' } }, error: null }));

	mock.module('../fetch-investigation', () => ({ fetchInvestigation: fetchMetadata }));
	mock.module('../investigation-session', () => ({
		fetchInvestigationSession: fetchSession,
		sendInvestigationMessage: async () => ({ ok: true }),
		stopInvestigationTurn: async () => {},
	}));
	mock.module('~api', () => ({
		api: {
			investigations: () => ({
				changes: { get: fetchChanges },
			}),
		},
	}));

	const { createInvestigationPage } = await import('../investigation-page.svelte');
	const page = createInvestigationPage(investigation.id, scope);
	try {
		await page.load();
		await Promise.resolve();
		await Promise.resolve();

		expect(fetchMetadata).toHaveBeenCalledTimes(1);
		expect(fetchSession).toHaveBeenCalledTimes(1);
		expect(fetchChanges).toHaveBeenCalledTimes(1);
	} finally {
		page.dispose();
	}
});

const deferred = <T>() => {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
};

test('the page waits for both the session and changes before showing the report and conversation', async () => {
	const investigation = {
		id: 'investigation',
		status: 'completed',
		project_id: scope.projectId,
		error_group: { id: scope.errorGroupId, resolution_state: 'unresolved' },
	} as unknown as InvestigationDetailSchema;
	const session = deferred<{
		session: InvestigationSessionSchema;
		status?: number;
		message: string;
	}>();
	const changes = deferred<{ data: { payload: { patch: string } }; error: null }>();

	mock.module('../fetch-investigation', () => ({
		fetchInvestigation: async () => ({ success: true, investigation }),
	}));
	mock.module('../investigation-session', () => ({
		fetchInvestigationSession: () => session.promise,
		sendInvestigationMessage: async () => ({ ok: true }),
		stopInvestigationTurn: async () => {},
	}));
	mock.module('~api', () => ({
		api: {
			investigations: () => ({
				changes: { get: () => changes.promise },
			}),
		},
	}));

	const { createInvestigationPage } = await import('../investigation-page.svelte');
	const page = createInvestigationPage(investigation.id, scope);

	try {
		expect(page.loading).toBe(true);
		await page.load();
		expect(page.investigation).toBe(investigation);
		expect(page.loading).toBe(true);

		session.resolve({
			session: {
				conversationId: 'conversation',
				revisions: [],
				before: null,
				workspaceReady: true,
				messages: [],
				status: { type: 'idle' },
				readOnly: false,
				canSendMessage: true,
			},
			message: '',
		});
		await session.promise;
		await Promise.resolve();
		expect(page.conversation?.state.ready).toBe(true);
		expect(page.loading).toBe(true);

		changes.resolve({ data: { payload: { patch: '' } }, error: null });
		await changes.promise;
		await Promise.resolve();
		expect(page.changes?.state.ready).toBe(true);
		expect(page.loading).toBe(false);
	} finally {
		page.dispose();
	}
});

test('publishing uses the reviewed revision and enables updates only after the fix changes', async () => {
	const investigation = {
		id: 'investigation',
		status: 'completed',
		confidence: 'medium',
		remediation_type: 'code_fix',
		github_repo_full_name: 'org/repo',
		fix_pr_number: null,
		fix_pr_revision_id: null,
		fix_pr_url: null,
		project_id: scope.projectId,
		error_group: { id: scope.errorGroupId, resolution_state: 'unresolved' },
	} as unknown as InvestigationDetailSchema;
	let revisionId = 'fix-one';
	let readOnly = true;
	const patch = 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-old\n+new\n';
	const fetchMetadata = mock(async () => ({ success: true, investigation }));
	const publish = mock(async (body: { revisionId: string }) => ({
		data: {
			payload: {
				message: 'Published',
				prNumber: 42,
				prUrl: 'https://github.com/org/repo/pull/42',
				prRevisionId: body.revisionId,
			},
		},
		error: null,
	}));

	mock.module('../fetch-investigation', () => ({ fetchInvestigation: fetchMetadata }));
	mock.module('../investigation-session', () => ({
		fetchInvestigationSession: async () => ({
			session: {
				conversationId: 'conversation',
				messages: [],
				revisions: [],
				before: null,
				workspaceReady: true,
				status: { type: 'idle' },
				readOnly,
				canSendMessage: !readOnly,
			},
			message: '',
		}),
		sendInvestigationMessage: async () => ({ ok: true }),
		stopInvestigationTurn: async () => {},
	}));
	mock.module('~api', () => ({
		api: {
			investigations: () => ({
				changes: { get: async () => ({ data: { payload: { patch, revisionId } }, error: null }) },
				fixPr: { post: publish },
			}),
		},
	}));

	const { createInvestigationPage } = await import('../investigation-page.svelte');
	const page = createInvestigationPage(investigation.id, scope);
	try {
		await page.load();
		await Promise.resolve();
		expect(page.pullRequest.available).toBe(false);
		await page.pullRequest.publish();
		expect(publish).not.toHaveBeenCalled();

		readOnly = false;
		await page.conversation?.refresh();
		expect(page.pullRequest.available).toBe(true);
		await page.pullRequest.publish();
		expect(publish).toHaveBeenLastCalledWith({ revisionId: 'fix-one' });
		expect(page.investigation?.fix_pr_revision_id).toBe('fix-one');
		expect(page.pullRequest.prNumber).toBe(42);
		expect(page.pullRequest.available).toBe(false);
		await page.pullRequest.publish();
		expect(publish).toHaveBeenCalledTimes(1);

		revisionId = 'fix-two';
		await page.changes?.refresh();
		readOnly = true;
		await page.conversation?.refresh();
		expect(page.pullRequest.available).toBe(false);
		await page.pullRequest.publish();
		expect(publish).toHaveBeenCalledTimes(1);

		readOnly = false;
		await page.conversation?.refresh();
		expect(page.pullRequest.available).toBe(true);
		await page.pullRequest.publish();
		expect(publish).toHaveBeenLastCalledWith({ revisionId: 'fix-two' });
		expect(page.investigation?.fix_pr_revision_id).toBe('fix-two');
		expect(page.pullRequest.available).toBe(false);
		expect(fetchMetadata).toHaveBeenCalledTimes(1);
	} finally {
		page.dispose();
	}
});
