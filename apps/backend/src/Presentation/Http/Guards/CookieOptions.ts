import type { AppConfig } from '../../../Infrastructure/Configuration/EnvironmentSchema.js';

export interface CookieOptions {
  readonly name: string;
  readonly httpOnly: true;
  readonly secure: boolean;
  readonly sameSite: 'Strict';
  readonly path: '/';
  readonly maxAgeSeconds?: number;
}

export type SessionCookieConfig = Pick<
  AppConfig,
  'SESSION_COOKIE_NAME' | 'COOKIE_SECURE' | 'SESSION_TTL_SECONDS'
>;

export function sessionCookieOptions(config: SessionCookieConfig): CookieOptions {
  return {
    name: config.SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'Strict',
    path: '/',
    maxAgeSeconds: config.SESSION_TTL_SECONDS,
  };
}

export function serializeSessionCookie(options: CookieOptions, value: string): string {
  const parts = [
    `${options.name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    `Path=${options.path}`,
    `SameSite=${options.sameSite}`,
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  if (options.maxAgeSeconds !== undefined) {
    parts.push(`Max-Age=${options.maxAgeSeconds}`);
  }
  return parts.join('; ');
}

export function serializeClearedSessionCookie(options: CookieOptions): string {
  const parts = [
    `${options.name}=`,
    'HttpOnly',
    `Path=${options.path}`,
    `SameSite=${options.sameSite}`,
    'Max-Age=0',
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
