import type { RuntimeExecutionKind } from '~db/schemas';

type ExecutionTypeLabel = {
	kind: string;
	http_method: string | null;
	route: string | null;
	name: string | null;
	execution_key: string;
};

export const formatExecutionTypeTitle = (item: ExecutionTypeLabel): string => {
	if (item.kind === 'http' && item.http_method && item.route) {
		return `${item.http_method} ${item.route}`;
	}
	if (item.name) return item.name;
	return item.execution_key;
};

export const formatExecutionActivityNoun = (kind: RuntimeExecutionKind): string => {
	switch (kind) {
		case 'http':
			return 'endpoint';
		case 'job':
		case 'scheduled':
			return 'job';
		case 'serverless':
		case 'interaction':
		case 'detached':
		case 'custom':
			return 'execution';
	}
};

export const formatExecutionKindLabel = (kind: RuntimeExecutionKind): string => {
	switch (kind) {
		case 'http':
			return 'HTTP request';
		case 'job':
			return 'Background job';
		case 'scheduled':
			return 'Scheduled job';
		case 'serverless':
			return 'Serverless function';
		case 'interaction':
			return 'Interaction';
		case 'detached':
			return 'Detached';
		case 'custom':
			return 'Custom';
	}
};

export const executionKindPillClass = (kind: RuntimeExecutionKind): string => {
	switch (kind) {
		case 'http':
			return 'border-pill-info-border bg-pill-info-bg text-pill-info-fg';
		case 'job':
		case 'scheduled':
			return 'border-pill-warning-border bg-pill-warning-bg text-pill-warning-fg';
		case 'serverless':
		case 'interaction':
			return 'border-pill-success-border bg-pill-success-bg text-pill-success-fg';
		case 'detached':
		case 'custom':
			return 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg';
	}
};
