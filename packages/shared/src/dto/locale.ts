import type { Locale } from '../constants/index.js';

export type LocaleDto = Locale;

export interface ChangeLocaleRequestDto {
  readonly locale: LocaleDto;
}

export interface LocalePreferenceDto {
  readonly locale: LocaleDto;
}

export interface LocaleResolutionDto {
  readonly resolvedLocale: LocaleDto;
  readonly source: 'PROFILE' | 'SESSION' | 'REQUEST' | 'DEFAULT';
}
