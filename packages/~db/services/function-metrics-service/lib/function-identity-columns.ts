import { FUNCTION_IDENTITY_VERSION } from '~core/constants';
import { toJsonb } from '../../../helpers';
import type { FunctionIdentityDescriptor } from '../../../schemas/function-metrics-declaration-schema';

export const functionIdentityColumns = (descriptor: FunctionIdentityDescriptor) => {
	if (descriptor.identity_kind === 'stable') {
		return {
			identity_version: FUNCTION_IDENTITY_VERSION,
			identity_kind: descriptor.identity_kind,
			descriptor: toJsonb(descriptor),
			path: descriptor.path,
			binding_name: descriptor.binding_name,
			declaration_kind: descriptor.declaration_kind,
			is_static: descriptor.is_static,
		};
	}

	return {
		identity_version: FUNCTION_IDENTITY_VERSION,
		identity_kind: descriptor.identity_kind,
		descriptor: toJsonb(descriptor),
		path: null,
		binding_name: null,
		declaration_kind: null,
		is_static: null,
	};
};
