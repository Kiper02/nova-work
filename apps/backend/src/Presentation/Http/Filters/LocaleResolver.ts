import type { Locale, LocaleSource } from '../../../Core/Domain/Shared/Services/Locale.js';
import { isSupportedLocale } from '../../../Core/Domain/Shared/Services/Locale.js';
import type { WarningSink } from './LocalizationService.js';

export type { Locale, LocaleSource } from '../../../Core/Domain/Shared/Services/Locale.js';
export { isSupportedLocale };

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

function normalizeLocale(value: string | undefined): Locale | undefined {
  if (value === undefined) {
    return undefined;
  }
  const normalized = value.trim().toUpperCase();
  return isSupportedLocale(normalized) ? normalized : undefined;
}

function fromAcceptLanguage(value: string | undefined): Locale | undefined {
  if (value === undefined || value.trim().length === 0) {
    return undefined;
  }
  const candidates = value
    .split(',')
    .map((part) => {
      const [rawTag, ...parameters] = part.trim().split(';');
      const qualityParameter = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.toLowerCase().startsWith('q='));
      const quality = qualityParameter === undefined ? 1 : Number(qualityParameter.slice(2));
      return { tag: rawTag ?? '', quality };
    })
    .filter((candidate) => Number.isFinite(candidate.quality) && candidate.quality > 0)
    .sort((left, right) => right.quality - left.quality);
  for (const candidate of candidates) {
    const locale = normalizeLocale(candidate.tag.slice(0, 2));
    if (locale !== undefined) {
      return locale;
    }
  }
  return undefined;
}

export class LocaleResolverService {
  private readonly defaultLocale: Locale;
  private readonly onWarning: WarningSink | undefined;

  constructor(
    defaultLocaleOrOptions: Locale | LocaleResolverOptions = 'EN',
    onWarning?: WarningSink,
  ) {
    const options: LocaleResolverOptions =
      typeof defaultLocaleOrOptions === 'string'
        ? { defaultLocale: defaultLocaleOrOptions, onWarning }
        : defaultLocaleOrOptions;
    this.defaultLocale = options.defaultLocale ?? 'EN';
    this.onWarning = options.onWarning ?? onWarning;
  }

  resolve(input: LocaleResolutionInput = {}): LocaleResolution {
    const profileLocale = this.sourceLocale(input.profile?.locale);
    if (profileLocale !== undefined) {
      return { locale: profileLocale, source: 'PROFILE' };
    }
    const sessionLocale = this.sourceLocale(input.session?.locale);
    if (sessionLocale !== undefined) {
      return { locale: sessionLocale, source: 'SESSION' };
    }
    const requestLocale = fromAcceptLanguage(input.acceptLanguage);
    if (requestLocale !== undefined) {
      return { locale: requestLocale, source: 'REQUEST' };
    }
    if (input.acceptLanguage !== undefined && input.acceptLanguage.trim().length > 0) {
      this.onWarning?.({
        code: 'LOCALE',
        reason: 'UNSUPPORTED_LOCALE',
        locale: input.acceptLanguage,
      });
    }
    return { locale: input.defaultLocale ?? this.defaultLocale, source: 'DEFAULT' };
  }

  resolveLocale(input: LocaleResolutionInput = {}): Locale {
    return this.resolve(input).locale;
  }

  private sourceLocale(value: string | undefined): Locale | undefined {
    if (value === undefined || value.trim().length === 0) {
      return undefined;
    }
    const locale = normalizeLocale(value);
    if (locale === undefined) {
      this.onWarning?.({ code: 'LOCALE', reason: 'UNSUPPORTED_LOCALE', locale: value });
    }
    return locale;
  }
}
