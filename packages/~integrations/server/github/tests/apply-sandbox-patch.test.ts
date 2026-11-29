import { describe, expect, test } from 'bun:test';
import { applySandboxPatch } from '../lib/apply-sandbox-patch';

const navbarPath = 'apps/web/src/lib/pages/landing-page/ui/landing-page-navbar.svelte';
const trailingContextLine = ` ${' '.repeat(12)}`;

const navbarPatch = [
	`diff --git a/${navbarPath} b/${navbarPath}`,
	'index 59bfec4..abde0b7 100644',
	`--- a/${navbarPath}`,
	`+++ b/${navbarPath}`,
	'@@ -23,7 +23,7 @@',
	'             <a href={ROUTES.web.documentation.root} class="text-foreground-light text-sm transition-colors hover:text-white">Docs</a>',
	' ',
	'             {#if $user}',
	'-            <a class="contents" href={ROUTES.web.dashboard.root}>',
	'+            <a class="contents" href={ROUTES.web.dashboard.projects}>',
	'                 <Button primary sm>Dashboard</Button>',
	'             </a>',
	trailingContextLine,
	'',
].join('\n');

const navbarOriginal = [
	...Array.from({ length: 22 }, () => ''),
	'            <a href={ROUTES.web.documentation.root} class="text-foreground-light text-sm transition-colors hover:text-white">Docs</a>',
	'',
	'            {#if $user}',
	'            <a class="contents" href={ROUTES.web.dashboard.root}>',
	'                <Button primary sm>Dashboard</Button>',
	'            </a>',
	' '.repeat(12),
	'',
].join('\n');

const readNavbar = async (path: string) => (path === navbarPath ? navbarOriginal : null);

describe('applySandboxPatch', () => {
	test('applies a hunk that ends on a whitespace-only context line', async () => {
		const result = await applySandboxPatch(navbarPatch, readNavbar);

		expect(Array.isArray(result)).toBe(true);
		if (!Array.isArray(result)) return;

		expect(result).toHaveLength(1);
		expect(result[0]?.path).toBe(navbarPath);
		expect(result[0]?.content).toContain('href={ROUTES.web.dashboard.projects}');
		expect(result[0]?.content).not.toContain('href={ROUTES.web.dashboard.root}');
	});

	test('returns a parse error instead of throwing when trailing hunk whitespace is stripped', async () => {
		const result = await applySandboxPatch(navbarPatch.trim(), readNavbar);

		expect(result).toEqual({
			error: 'Added line count did not match for hunk at line 5',
		});
	});

	test('rejects binary patches', async () => {
		const result = await applySandboxPatch(
			['diff --git a/photo.png b/photo.png', 'GIT binary patch', ''].join('\n'),
			async () => '',
		);

		expect(result).toEqual({
			error: 'The sandbox patch includes binary files that cannot be applied.',
		});
	});

	test('rejects an empty patch', async () => {
		const result = await applySandboxPatch('', async () => '');

		expect(result).toEqual({
			error: 'The sandbox patch is empty or could not be parsed.',
		});
	});
});
