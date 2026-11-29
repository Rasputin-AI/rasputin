const focusableSelector = [
	'button:not([disabled])',
	'a[href]',
	'input:not([disabled])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'[contenteditable="true"]',
	'[tabindex]:not([tabindex="-1"])',
].join(',');

export const focusDrawer = (panel: HTMLElement, close: () => void) => {
	const previous = document.activeElement;
	const firstButton = panel.querySelector<HTMLButtonElement>('button:not([disabled])');

	(firstButton ?? panel).focus({ preventScroll: true });

	const handleKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented || event.isComposing) return;

		if (event.key === 'Escape') {
			event.preventDefault();
			close();
			return;
		}

		if (event.key !== 'Tab') return;

		const elements = [...panel.querySelectorAll<HTMLElement>(focusableSelector)].filter(
			(element) =>
				element.tabIndex >= 0 &&
				!element.closest('[inert], [hidden]') &&
				element.getClientRects().length > 0,
		);
		const first = elements[0] ?? panel;
		const last = elements.at(-1) ?? panel;
		const active = document.activeElement;

		if (event.shiftKey && (active === first || active === panel)) {
			event.preventDefault();
			last.focus({ preventScroll: true });
		} else if (!event.shiftKey && (active === last || active === panel)) {
			event.preventDefault();
			first.focus({ preventScroll: true });
		}
	};

	panel.addEventListener('keydown', handleKey);

	return () => {
		panel.removeEventListener('keydown', handleKey);
		const active = document.activeElement;

		if (
			previous instanceof HTMLElement &&
			previous.isConnected &&
			(panel.contains(active) || active === document.body)
		) {
			previous.focus({ preventScroll: true });
		}
	};
};
