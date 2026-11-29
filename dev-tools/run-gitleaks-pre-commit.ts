import { chmodSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const VERSION = '8.30.1';
const repoRoot = join(import.meta.dir, '..');

const RELEASES: Record<string, { file: string; sha256: string }> = {
	'darwin-arm64': {
		file: `gitleaks_${VERSION}_darwin_arm64.tar.gz`,
		sha256: 'b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5',
	},
	'darwin-x64': {
		file: `gitleaks_${VERSION}_darwin_x64.tar.gz`,
		sha256: 'dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709',
	},
	'linux-arm64': {
		file: `gitleaks_${VERSION}_linux_arm64.tar.gz`,
		sha256: 'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080',
	},
	'linux-x64': {
		file: `gitleaks_${VERSION}_linux_x64.tar.gz`,
		sha256: '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb',
	},
	'windows-arm64': {
		file: `gitleaks_${VERSION}_windows_arm64.zip`,
		sha256: 'b95f5e4f5c425cedca7ee203d9afd29597e692c4924a12ed42f970537c72cc0f',
	},
	'windows-x64': {
		file: `gitleaks_${VERSION}_windows_x64.zip`,
		sha256: 'd29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e',
	},
};

const osName = process.platform === 'win32' ? 'windows' : process.platform;
const release = RELEASES[`${osName}-${process.arch}`];
if (!release) {
	throw new Error(`No gitleaks ${VERSION} build for ${osName}-${process.arch}`);
}

const binName = process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks';
const versionDir = join(homedir(), '.cache', 'gitleaks', VERSION);
const binPath = join(versionDir, binName);

if (!existsSync(binPath)) {
	rmSync(versionDir, { recursive: true, force: true });
	mkdirSync(versionDir, { recursive: true });

	const url = `https://github.com/gitleaks/gitleaks/releases/download/v${VERSION}/${release.file}`;
	console.log(`Downloading gitleaks v${VERSION}...`);
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to download gitleaks: ${response.status} ${url}`);
	}

	const bytes = new Uint8Array(await response.arrayBuffer());
	const digest = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
	if (digest !== release.sha256) {
		throw new Error(`gitleaks checksum mismatch: expected ${release.sha256}, got ${digest}`);
	}

	const archivePath = join(versionDir, release.file);
	await Bun.write(archivePath, bytes);

	const extract = Bun.spawn(
		release.file.endsWith('.zip')
			? ['tar', '-xf', archivePath, '-C', versionDir]
			: ['tar', '-xzf', archivePath, '-C', versionDir],
		{ stdout: 'inherit', stderr: 'inherit' },
	);
	const extractCode = await extract.exited;
	rmSync(archivePath, { force: true });
	if (extractCode !== 0) {
		throw new Error(`Failed to extract gitleaks archive (exit ${extractCode})`);
	}
	if (!existsSync(binPath)) {
		throw new Error(`gitleaks binary missing after extract: ${binPath}`);
	}
	if (process.platform !== 'win32') {
		chmodSync(binPath, 0o755);
	}
}

const scan = Bun.spawn(
	[
		binPath,
		'git',
		'--pre-commit',
		'--redact',
		'--staged',
		'--verbose',
		'--no-banner',
		'--config',
		join(repoRoot, '.gitleaks.toml'),
		repoRoot,
	],
	{ cwd: repoRoot, stdout: 'inherit', stderr: 'inherit' },
);
process.exit(await scan.exited);
