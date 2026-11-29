import { detect, type OperatingSystem } from 'detect-browser';

const MOBILE_OPERATING_SYSTEMS: OperatingSystem[] = [
	'iOS',
	'Android OS',
	'BlackBerry OS',
	'Windows Mobile',
	'Amazon OS',
];

export const getPlatformInfo = () => {
	const info = detect();

	const os = info?.os as OperatingSystem | null;

	const isIOS = os === 'iOS';
	const isAndroid = os === 'Android OS';
	const isMobile = os !== null && MOBILE_OPERATING_SYSTEMS.includes(os);

	return {
		isMobile,
		isIOS,
		isAndroid,
	};
};

export const { isMobile, isIOS, isAndroid } = getPlatformInfo();
