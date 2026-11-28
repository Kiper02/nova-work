export type Locale = 'EN' | 'RU';

export type LocaleSource = 'PROFILE' | 'SESSION' | 'REQUEST' | 'DEFAULT';

export function isSupportedLocale(value: unknown): value is Locale {
  return value === 'EN' || value === 'RU';
}
