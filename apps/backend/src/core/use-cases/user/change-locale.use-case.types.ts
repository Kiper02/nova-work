import type { Locale } from '../../domain/Shared/value-objects/locale.js';
import type { UserRepositoryPort } from '../../domain/User/repositories/user.repository.js';

export interface ChangeLocaleInput {
  readonly userId: string;
  readonly locale: string;
  readonly correlationId?: string | undefined;
}

export interface ChangeLocaleResult {
  readonly userId: string;
  readonly locale: Locale;
  readonly updatedAt: string;
  readonly correlationId: string;
}

export type LocaleChangeUserRepository = Pick<UserRepositoryPort, 'findById' | 'save'>;
