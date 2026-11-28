export type UserLocale = 'EN' | 'RU';

export interface User {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PublicUser {
  readonly id: string;
  readonly email: string;
  readonly locale: UserLocale;
}

export interface CreateUserInput {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt?: string;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeLocale(locale: string | undefined): UserLocale {
  const normalized = locale?.trim().toUpperCase();
  return normalized === 'RU' ? 'RU' : 'EN';
}

export function createUser(input: CreateUserInput): User {
  const timestamp = input.createdAt ?? new Date().toISOString();
  return {
    id: input.id,
    email: normalizeEmail(input.email),
    passwordHash: input.passwordHash,
    locale: normalizeLocale(input.locale),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    locale: user.locale,
  };
}

export function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'id') === 'string' &&
    typeof Reflect.get(value, 'email') === 'string' &&
    typeof Reflect.get(value, 'passwordHash') === 'string' &&
    typeof Reflect.get(value, 'locale') === 'string' &&
    typeof Reflect.get(value, 'createdAt') === 'string' &&
    typeof Reflect.get(value, 'updatedAt') === 'string'
  );
}
