import type { Selectable } from 'kysely';
import type { SlackInstallations } from '../../../types';

export type SlackInstallationsRow = Selectable<SlackInstallations>;
export type SlackInstallationPublicRow = Omit<SlackInstallationsRow, 'encrypted_bot_token'>;
