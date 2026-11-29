import { RECORDABLE_EXECUTION_KINDS } from '~core/lib/execution-recording-key';
import { formatExecutionKindLabel } from './format-execution-type-title';

export const CAPTURE_KIND_OPTIONS = RECORDABLE_EXECUTION_KINDS.map((kind) => ({
	value: kind,
	label: formatExecutionKindLabel(kind),
}));

export const CAPTURE_HTTP_METHOD_OPTIONS = [
	'GET',
	'POST',
	'PUT',
	'PATCH',
	'DELETE',
	'HEAD',
	'OPTIONS',
].map((value) => ({ value, label: value }));
