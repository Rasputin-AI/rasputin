interface HasLengthOptions {
	max?: number;
	min?: number;
}

type HasLengthPayload = HasLengthOptions | number;

export const hasLength = (value: string, length: HasLengthPayload) => {
	if (typeof length === 'number') {
		return value.length === length;
	}

	const { max, min } = length;
	let valid = true;
	if (typeof max === 'number' && value.length > max) {
		valid = false;
	}
	if (typeof min === 'number' && value.length < min) {
		valid = false;
	}
	return valid;
};

export const isEmail = (value: string) => {
	const regex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,63})+$/;
	return regex.test(value);
};

export const isNotEmpty = (value: string) => value.length > 0;
