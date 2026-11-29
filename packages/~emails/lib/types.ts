import type { FC } from 'react';

export type EmailTemplate<P extends object> = FC<P> & {
	subject: string;
	PreviewProps?: P;
};
