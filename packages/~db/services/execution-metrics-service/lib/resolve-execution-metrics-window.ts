import { TABLES } from '~core/constants';
import type { FunctionListRange } from '~core/data-types';
import { resolveFunctionTimeWindow } from '~core/lib/function-metrics/function-time-window';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';

export type QueryExecutionMetricsInput = {
	organizationId: string;
	projectId: string;
	environment: Environment;
	executionTypeId?: string;
	release?: string;
	range: FunctionListRange;
	from?: Date;
	to: Date;
};

const projectOwned = async (input: QueryExecutionMetricsInput): Promise<boolean> => {
	const project = await db
		.selectFrom(TABLES.Project)
		.select('id')
		.where('id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.executeTakeFirst();

	return Boolean(project);
};

export const resolveExecutionMetricsWindow = async (input: QueryExecutionMetricsInput) => {
	const window = resolveFunctionTimeWindow(
		{
			range: input.range,
			from: input.from?.toISOString(),
			to: input.to.toISOString(),
		},
		input.to,
	);

	if (!window || !(await projectOwned(input))) return null;

	return window;
};
