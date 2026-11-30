import type { Locale } from '../../Shared/value-objects/locale.js';

export type UserLocale = Locale;

export interface UserPublicData {
  readonly id: string;
  readonly email: string;
  readonly locale: UserLocale;
}

export interface UserInput {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}
