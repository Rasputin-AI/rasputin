import type { InstrumentationParamBinding } from '../../data-types';

export const replayFunctionParams = (
	functionId: string,
	runtimeState: {
		functions?: ReadonlyArray<{ functionId: string; params?: InstrumentationParamBinding[] }>;
	} | null,
) => runtimeState?.functions?.find((fn) => fn.functionId === functionId)?.params ?? [];
