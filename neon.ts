import { defineConfig } from '@neon/config/v1';

export default defineConfig({
	preview: {
		buckets: {
			'public-assets': { access: 'public_read' },
		},
	},
});
