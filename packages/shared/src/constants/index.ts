export const API_PREFIX = '/api/v1';

export const SUPPORTED_LOCALES = ['EN', 'RU'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'EN';

export const SESSION_COOKIE_NAME = 'nova_session';

export const SESSION_HEADER_NAME = 'x-session-id';

export const CSRF_HEADER_NAME = 'x-csrf-token';

export const SESSION_TTL_SECONDS = 3600;

export const CACHE_TTL_SECONDS = 60;

export const PUBLIC_BUCKET = 'nova-public';

export const PRIVATE_BUCKET = 'nova-private';

export const EVENT_TYPES = {
  USER_LOCALE_CHANGED: 'user.locale.changed',
  USER_PROFILE_UPDATED: 'user.profile.updated',
  REFERENCE_UPDATED: 'reference.updated',
  PAYMENT_OPERATION_RECORDED: 'payment.operation.recorded',
} as const;
