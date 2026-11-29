import { resolveInputSize } from '../../input/lib';

export function getTextareaFieldClasses(sm: boolean, md: boolean) {
	const size = resolveInputSize(sm, md);

	return {
		fieldPadding: {
			sm: 'px-2.5 py-1.5 text-xs',
			md: 'px-2.5 py-2 text-sm',
			default: 'px-3 py-2 text-sm',
		}[size],
		minHeight: {
			sm: 'min-h-20',
			md: 'min-h-24',
			default: 'min-h-28',
		}[size],
	};
}
