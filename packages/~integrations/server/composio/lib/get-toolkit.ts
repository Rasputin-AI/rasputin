import { ComposioToolkitNotFoundError } from '@composio/core';
import type { ToolkitRecord } from './composio-types';
import { getComposioClient } from './init-composio-client';
import { UnknownToolkitError } from './unknown-toolkit-error';

export const getToolkit = async (slug: string): Promise<ToolkitRecord> => {
	try {
		return await getComposioClient().toolkits.get(slug);
	} catch (error) {
		if (error instanceof ComposioToolkitNotFoundError) {
			throw new UnknownToolkitError(slug);
		}

		throw error;
	}
};
