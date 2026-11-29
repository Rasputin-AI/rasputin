import { fileURLToPath } from 'node:url';
import { configDotenv } from 'dotenv';
import { buildEnv } from './build-env';

configDotenv({
	path: fileURLToPath(new URL('../../.env', import.meta.url)),
	override: false,
	quiet: true,
});

const env = buildEnv(process.env);

export default env;
