import type { JobsOptions } from 'bullmq';

type JobQueue<DataType, NameType extends string> = {
	add: (name: NameType, data: DataType, opts?: JobsOptions) => Promise<unknown>;
};

export const addJob = async <DataType, NameType extends string>(
	queue: JobQueue<DataType, NameType>,
	name: NameType,
	data: DataType,
	opts?: JobsOptions,
): Promise<void> => {
	try {
		await queue.add(name, data, opts);
	} catch (error) {
		if (error instanceof Error && /already exists/i.test(error.message)) return;
		throw error;
	}
};
