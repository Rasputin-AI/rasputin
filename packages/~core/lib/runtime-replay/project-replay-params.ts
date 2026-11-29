import { isRecord } from '~utils/is-record';
import type { InstrumentationParamBinding } from '../../data-types';
import type { CapturedValueCompleteness } from '../runtime-derivation/captured-value-markers';

export type KnownReplayBinding = {
	name: string;
	value: unknown;
	origin?: 'captured' | 'unavailable';
	completeness?: CapturedValueCompleteness;
};

const projectBinding = (
	binding: InstrumentationParamBinding,
	value: unknown,
): KnownReplayBinding[] => {
	if (binding.kind === 'identifier') return [{ name: binding.name, value }];
	if (binding.kind === 'omitted') return [];
	if (binding.kind === 'rest') return projectBinding(binding.binding, value);
	if (binding.kind === 'object') {
		const record = isRecord(value) ? value : null;
		return binding.properties.flatMap((property) =>
			projectBinding(property.binding, record?.[property.key]),
		);
	}
	const items = Array.isArray(value) ? value : [];
	const projected: KnownReplayBinding[] = [];
	let index = 0;
	for (const element of binding.elements) {
		if (element.kind === 'omitted') {
			index += 1;
			continue;
		}
		projected.push(...projectBinding(element, items[index]));
		index += 1;
	}
	return projected;
};

export const projectReplayParams = (
	params: InstrumentationParamBinding[],
	args: unknown[],
): KnownReplayBinding[] => {
	const projected: KnownReplayBinding[] = [];
	let argIndex = 0;
	for (const param of params) {
		if (param.kind === 'omitted') {
			argIndex += 1;
			continue;
		}
		if (param.kind === 'rest') {
			projected.push(...projectBinding(param, args.slice(argIndex)));
			break;
		}
		projected.push(...projectBinding(param, args[argIndex]));
		argIndex += 1;
	}
	return projected;
};
