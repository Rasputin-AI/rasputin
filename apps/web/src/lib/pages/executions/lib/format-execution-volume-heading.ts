import type { FunctionListRange } from '~core/data-types';
import { formatFunctionCount } from '../../functions/lib/format-function-metrics';
import { functionRangePeriodLabel } from '../../functions/lib/function-range-options';

export const formatExecutionVolumeHeading = (
	count: string | null,
	range: FunctionListRange,
): string => {
	if (count === null) return 'Executions';
	const noun = BigInt(count) === 1n ? 'execution' : 'executions';
	return `${formatFunctionCount(count)} ${noun} in the ${functionRangePeriodLabel(range)}`;
};
