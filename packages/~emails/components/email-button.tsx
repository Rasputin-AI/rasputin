import type { ReactNode } from 'react';
import { Button } from 'react-email';

type EmailButtonProps = {
	href: string;
	children: ReactNode;
};

export function EmailButton({ href, children }: EmailButtonProps) {
	return (
		<Button
			href={href}
			className="rounded-md bg-brand-button px-6 py-3 text-[15px] font-semibold text-foreground-contrast"
		>
			{children}
		</Button>
	);
}
