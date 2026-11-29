import { $ } from 'bun';
import env from '../packages/~env';

const url = env.database.DIRECT_URL;
if (!url) throw new Error('DATABASE_URL is not set');

await $`kysely-codegen --dialect postgres --url ${url} --out-file packages/~db/types.ts --numeric-parser number`;
console.log('DB types generated at packages/~db/types.ts');
