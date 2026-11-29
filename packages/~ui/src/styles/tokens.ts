/** Light-mode @theme colors from global.css, as hex. React Email cannot read CSS variables. */
export const colors = {
	brand: {
		default: '#99293f',
		link: '#7e2031',
		button: '#b63551',
	},
	foreground: {
		default: '#1b1918',
		light: '#56504e',
		lighter: '#77716e',
		contrast: '#fafafa',
	},
	background: {
		default: '#f6f4f4',
		alternative: '#efedeb',
	},
	border: {
		default: '#dedad8',
		muted: '#eae7e6',
	},
} as const;

export const fonts = {
	sans: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
} as const;
