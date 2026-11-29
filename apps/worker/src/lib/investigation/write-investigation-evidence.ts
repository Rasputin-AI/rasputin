import {
	AGENT_RUNTIME_VALUE_RULES,
	captureProfileExplanation,
	formatRuntimeReplayDocument,
	runtimeCaptureCompleteness,
} from '~core/lib/runtime-replay';
import { investigationResultJsonSchema } from '~db/schemas';
import { Boxd } from '~integrations/server';
import { REPO_ROOT } from './investigation-config';
import { investigationInstructions } from './investigation-instructions';
import type { InvestigationContext } from './load-investigation-context';

const RASPUTIN_DIR = `${REPO_ROOT}/.rasputin`;

const captureContract = (context: InvestigationContext): string => {
	const runtime = context.runtimeState;
	const thisOccurrence = runtime
		? [
				`This occurrence's capture is **${runtimeCaptureCompleteness(runtime)}**.`,
				captureProfileExplanation(runtime.captureProfile),
			]
				.filter(Boolean)
				.join('\n')
		: 'No runtime state was captured for the selected occurrence.';

	return `# Rasputin capture contract

This machine's \`/repo\` is the customer repository at the failing deploy.

## Files

- \`/repo/.rasputin/runtime-replay.md\` — recorded execution as a call tree
- \`/repo/.rasputin/runtime-state.json\` — machine-readable captured values, or \`null\` if none
- \`/repo/.rasputin/incident.json\` — error group and the selected occurrence
- \`/repo/.rasputin/capture-contract.md\` — this file
- \`/repo/.rasputin/instructions.md\` — what to investigate and how to finish
- \`/repo/.rasputin/result.schema.json\` — required shape of \`result.json\`

## Recorded execution

\`runtime-replay.md\` is a formatted production execution capture, not a full memory dump.
\`runtime-state.json\` is the same recording as structured values.

Each call shows the function, file, duration, arguments, nested calls, and the
return or throw. Values use the same capture encoding as the replay debugger.
When present, \`input\` is this execution's captured input snapshot and is
separate from function arguments.

\`captureProfile\` describes how complete the recording is (\`full\` / \`partial\` / \`none\` for boundaries, values, and timings). \`source\` is \`automatic\`, \`manual\` (\`execution.trace()\`), or \`scope-only\` (execution recorded, no functions instrumented).

## Honesty rules

${AGENT_RUNTIME_VALUE_RULES.map((rule) => `- ${rule}`).join('\n')}

## This occurrence

${thisOccurrence}
`;
};

const investigationIncident = (context: InvestigationContext) => {
	const { errorGroup, occurrence } = context;
	return {
		errorGroup: {
			message: errorGroup.message,
			errorType: errorGroup.errorType,
			...(errorGroup.errorCode ? { errorCode: errorGroup.errorCode } : {}),
			...(errorGroup.culprit ? { culprit: errorGroup.culprit } : {}),
		},
		occurrence: occurrence
			? {
					message: occurrence.message,
					origin: occurrence.origin,
					stackFrames: occurrence.stackFrames,
					request: occurrence.request,
				}
			: null,
	};
};

export const writeInvestigationEvidence = async (
	machineId: string,
	context: InvestigationContext,
): Promise<void> => {
	const mkdir = await Boxd.execMachine(machineId, { command: ['mkdir', '-p', RASPUTIN_DIR] });
	if (!mkdir.success) {
		throw new Error(mkdir.stderr.trim() || mkdir.stdout.trim() || 'failed to create .rasputin');
	}

	const incidentJson = `${JSON.stringify(investigationIncident(context), null, 2)}\n`;
	const runtimeReplay = formatRuntimeReplayDocument(context.runtimeState);
	const runtimeState = `${JSON.stringify(context.runtimeState, null, 2)}\n`;

	await Promise.all([
		Boxd.uploadFile(machineId, `${RASPUTIN_DIR}/runtime-replay.md`, runtimeReplay),
		Boxd.uploadFile(machineId, `${RASPUTIN_DIR}/runtime-state.json`, runtimeState),
		Boxd.uploadFile(machineId, `${RASPUTIN_DIR}/incident.json`, incidentJson),
		Boxd.uploadFile(machineId, `${RASPUTIN_DIR}/capture-contract.md`, captureContract(context)),
		Boxd.uploadFile(
			machineId,
			`${RASPUTIN_DIR}/instructions.md`,
			investigationInstructions(context.toolkits),
		),
		Boxd.uploadFile(
			machineId,
			`${RASPUTIN_DIR}/result.schema.json`,
			`${JSON.stringify(investigationResultJsonSchema, null, 2)}\n`,
		),
	]);
};
