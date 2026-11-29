import { pixelBasedPreset, type TailwindConfig } from 'react-email';
import { colors, fonts } from '~ui/styles/tokens';

export const emailTailwindConfig = {
	presets: [pixelBasedPreset],
	theme: {
		borderRadius: {
			none: '0px',
			sm: '6px',
			md: '8px',
			lg: '12px',
			xl: '16px',
			full: '9999px',
		},
		extend: {
			colors,
			fontFamily: {
				sans: [fonts.sans],
			},
		},
	},
} satisfies TailwindConfig;
