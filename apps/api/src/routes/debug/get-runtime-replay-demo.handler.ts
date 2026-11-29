import { Elysia, t } from 'elysia';
import { runRuntimeReplayDemoCheckout } from '@/lib/runtime-replay-demo/run-runtime-replay-demo-checkout';

const querySchema = t.Object({
	organizationId: t.Optional(t.String()),
});

export const getRuntimeReplayDemoHandler = new Elysia().get(
	'/runtimeReplayDemo',
	async ({ query }) => {
		await runRuntimeReplayDemoCheckout({
			organizationId: query.organizationId ?? 'org_runtime_replay_demo',
		});
	},
	{ query: querySchema },
);
