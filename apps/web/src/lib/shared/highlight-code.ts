import hljs from 'highlight.js/lib/common';

export const highlightLanguage = (lang: string): string => {
	const name = lang.toLowerCase();
	if (hljs.getLanguage(name)) return name;
	if (name === 'svelte' || name === 'vue') return 'xml';
	return 'plaintext';
};

const languageFromPath = (path: string): string => {
	const filename = path.split('/').pop() ?? path;
	const dot = filename.lastIndexOf('.');
	if (dot === -1) return 'plaintext';

	const ext = filename.slice(dot + 1).toLowerCase();
	switch (ext) {
		case 'ts':
		case 'tsx':
		case 'mts':
		case 'cts':
			return 'typescript';
		case 'js':
		case 'jsx':
		case 'mjs':
		case 'cjs':
			return 'javascript';
		case 'py':
			return 'python';
		case 'go':
			return 'go';
		case 'rs':
			return 'rust';
		case 'java':
			return 'java';
		case 'kt':
		case 'kts':
			return 'kotlin';
		case 'rb':
			return 'ruby';
		case 'php':
			return 'php';
		case 'css':
			return 'css';
		case 'scss':
			return 'scss';
		case 'html':
		case 'svelte':
		case 'vue':
			return 'xml';
		case 'json':
			return 'json';
		case 'md':
		case 'mdx':
			return 'markdown';
		case 'sql':
			return 'sql';
		case 'sh':
		case 'bash':
		case 'zsh':
			return 'bash';
		case 'yml':
		case 'yaml':
			return 'yaml';
		default:
			return 'plaintext';
	}
};

export const highlightCode = (code: string, languageHint: string): string => {
	return hljs.highlight(code, { language: highlightLanguage(languageHint) }).value;
};

export const highlightCodeFromPath = (code: string, path: string): string => {
	return highlightCode(code, languageFromPath(path));
};
