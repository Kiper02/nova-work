import {
  SUPPORTED_LOCALES,
  type Locale,
} from '../../../../../packages/shared/src/constants/index.js';

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly locale: Locale;
}

export function isLocale(value: unknown): value is Locale {
  return SUPPORTED_LOCALES.some((candidate) => candidate === value);
}

export function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    typeof Reflect.get(value, 'id') === 'string' &&
    typeof Reflect.get(value, 'email') === 'string' &&
    isLocale(Reflect.get(value, 'locale'))
  );
}

export function mapAuthUserDto(value: unknown): AuthUser {
  if (!isAuthUser(value)) {
    throw new Error('Invalid auth user DTO');
  }
  return { id: value.id, email: value.email, locale: value.locale };
}

export function toPublicUserView(user: AuthUser): AuthUser {
  return { id: user.id, email: user.email, locale: user.locale };
}
