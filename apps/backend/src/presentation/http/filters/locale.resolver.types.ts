import type { Locale, LocaleSource } from '../../../core/domain/Shared/value-objects/locale.js';
import type { WarningSink } from '../../locales/localization.service.types.js';

export type { Locale, LocaleSource } from '../../../core/domain/Shared/value-objects/locale.js';

export interface LocaleProfileSource {
  readonly locale: string | undefined;
}

export interface LocaleSessionSource {
  readonly locale: string | undefined;
}

export interface LocaleResolutionInput {
  readonly profile?: LocaleProfileSource | undefined;
  readonly session?: LocaleSessionSource | undefined;
  readonly acceptLanguage?: string | undefined;
  readonly defaultLocale?: Locale | undefined;
}

export interface LocaleResolverOptions {
  readonly defaultLocale?: Locale | undefined;
  readonly onWarning?: WarningSink | undefined;
}

export interface LocaleResolution {
  readonly locale: Locale;
  readonly source: LocaleSource;
}
