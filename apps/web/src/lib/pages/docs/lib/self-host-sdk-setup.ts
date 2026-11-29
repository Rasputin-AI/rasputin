import type { Attachment } from 'svelte/attachments';
import { deriveSdkClientCodeBlock } from './derive-sdk-client-code-block';
import { DOCS_PLATFORM_OPTIONS, type DocsPlatform, toDocsServerPlatform } from './docs-platform';
import { sveltekitServerHooksExample } from './sveltekit-installation-content';

export type SelfHostSdkId = DocsPlatform;

export const SELF_HOST_SDK_SETUP = DOCS_PLATFORM_OPTIONS.map((option) => ({
	...option,
	snippet:
		option.id === 'sveltekit'
			? sveltekitServerHooksExample
			: deriveSdkClientCodeBlock(toDocsServerPlatform(option.id)),
}));

export const SELF_HOST_DEFAULT_SDK: SelfHostSdkId = 'node';

export const nextSelfHostSdkId = (
	selectedId: SelfHostSdkId,
	key: string,
): SelfHostSdkId | undefined => {
	const index = SELF_HOST_SDK_SETUP.findIndex((sdk) => sdk.id === selectedId);
	let nextIndex: number | undefined;

	if (key === 'ArrowRight' || key === 'ArrowDown') {
		nextIndex = index + 1;
	} else if (key === 'ArrowLeft' || key === 'ArrowUp') {
		nextIndex = index - 1;
	} else if (key === 'Home') {
		nextIndex = 0;
	} else if (key === 'End') {
		nextIndex = SELF_HOST_SDK_SETUP.length - 1;
	}

	if (nextIndex === undefined) {
		return undefined;
	}

	const count = SELF_HOST_SDK_SETUP.length;
	return SELF_HOST_SDK_SETUP[((nextIndex % count) + count) % count]?.id;
};

export const attachSelectedSdkTabMetrics = (
	selectedId: SelfHostSdkId,
	onMetrics: (left: number, width: number) => void,
): Attachment => {
	return (element) => {
		const update = () => {
			const tab = element.querySelector<HTMLElement>(`#self-host-sdk-tab-${selectedId}`);
			if (!tab) {
				return;
			}

			onMetrics(tab.offsetLeft, tab.offsetWidth);
		};

		const observer = new ResizeObserver(update);
		observer.observe(element);
		update();
		return () => observer.disconnect();
	};
};

export const attachSdkSnippetHeight = (
	onHeight: (height: number) => void,
): Attachment<HTMLElement> => {
	return (element) => {
		const update = () => {
			onHeight(element.offsetHeight);
		};

		const observer = new ResizeObserver(update);
		observer.observe(element);
		update();
		return () => observer.disconnect();
	};
};
