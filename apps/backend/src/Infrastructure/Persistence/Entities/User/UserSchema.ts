import { DomainError } from '../../../../Core/Domain/Shared/Exceptions/DomainError.js';
import type { UserLocale } from '../../../../Core/Domain/User/Entities/User.js';

export interface UserSchemaInput {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class UserSchema {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt: string;
  readonly updatedAt: string;

  static readonly tableName = 'users';
  static readonly uniqueEmailIndex = 'uq_users_email';
  static readonly hiddenColumns = ['passwordHash'] as const;

  constructor(input: UserSchemaInput) {
    this.id = input.id;
    this.email = UserSchema.normalizeEmail(input.email);
    this.passwordHash = UserSchema.requirePasswordHash(input.passwordHash);
    this.locale = UserSchema.normalizeLocale(input.locale);
    this.createdAt = UserSchema.utcTimestamp(input.createdAt, 'createdAt');
    this.updatedAt = UserSchema.utcTimestamp(input.updatedAt, 'updatedAt');
  }

  static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  static normalizeLocale(locale: string | undefined): UserLocale {
    if (locale === 'EN' || locale === 'RU') {
      return locale;
    }
    throw new DomainError('SYSTEM.VALIDATION_FAILED', { field: 'locale' });
  }

  static requirePasswordHash(passwordHash: string): string {
    if (passwordHash.length === 0) {
      throw new DomainError('SYSTEM.VALIDATION_FAILED', { field: 'passwordHash' });
    }
    return passwordHash;
  }

  static utcTimestamp(value: string, field: string): string {
    const timestamp = Date.parse(value);
    if (!Number.isFinite(timestamp)) {
      throw new DomainError('SYSTEM.VALIDATION_FAILED', { field });
    }
    return new Date(timestamp).toISOString();
  }

  toJSON(): Record<string, string> {
    return {
      id: this.id,
      email: this.email,
      locale: this.locale,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
