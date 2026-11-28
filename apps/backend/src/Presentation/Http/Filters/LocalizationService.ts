import type { ErrorCode, ErrorContext } from '../../../Core/Domain/Shared/Enums/ErrorCode.js';
import { createLogEvent } from '../../../Core/Domain/Shared/Events/LogEvent.js';
import type { LoggerPort } from '../../../Core/Ports/LoggerPort.js';
import type { Locale } from '../../../Core/Domain/Shared/Services/Locale.js';
import { enDictionary } from '../../Locales/en.js';
import { ruDictionary } from '../../Locales/ru.js';

export type { Locale } from '../../../Core/Domain/Shared/Services/Locale.js';

export interface LocalizedMessage {
  readonly code: ErrorCode;
  readonly locale: Locale;
  readonly message: string;
  readonly version: number;
}

export type Dictionary = Readonly<Record<ErrorCode, LocalizedMessage>>;

export type LocalizationWarningReason =
  'MISSING_DICTIONARY' | 'MISSING_PARAMETER' | 'INTERPOLATION_FAILED' | 'UNSUPPORTED_LOCALE';

export interface LocalizationWarning {
  readonly code: string;
  readonly reason: LocalizationWarningReason;
  readonly locale?: string;
  readonly parameter?: string;
}

export type WarningSink = (warning: LocalizationWarning) => void;

export interface LocalizationServiceOptions {
  readonly defaultLocale?: Locale | undefined;
  readonly onWarning?: WarningSink | undefined;
  readonly logger?: LoggerPort | undefined;
  readonly dictionaries?: Partial<Record<Locale, Partial<Dictionary>>> | undefined;
}

const emptyWarningSink: WarningSink = () => undefined;

const unexpectedFallback: LocalizedMessage = {
  code: 'SYSTEM.UNEXPECTED',
  locale: 'EN',
  message: 'An unexpected error occurred. Please try again later.',
  version: 1,
};

export function interpolate(
  template: string,
  context: ErrorContext,
  onInterpolationIssue?: (parameter: string, reason: LocalizationWarningReason) => void,
): string {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (match, parameter: string) => {
    const value = Reflect.get(context, parameter);
    if (value === undefined) {
      onInterpolationIssue?.(parameter, 'MISSING_PARAMETER');
      return match;
    }
    try {
      return typeof value === 'object' ? JSON.stringify(value) : String(value);
    } catch {
      onInterpolationIssue?.(parameter, 'INTERPOLATION_FAILED');
      return match;
    }
  });
}

export class LocalizationService {
  private readonly dictionaries: Readonly<Record<Locale, Partial<Dictionary>>>;
  private readonly defaultLocale: Locale;
  private readonly onWarning: WarningSink;
  private readonly logger: LoggerPort | undefined;

  constructor(options: LocalizationServiceOptions = {}) {
    this.dictionaries = {
      EN: options.dictionaries?.EN ?? enDictionary,
      RU: options.dictionaries?.RU ?? ruDictionary,
    };
    this.defaultLocale = options.defaultLocale ?? 'EN';
    this.onWarning = options.onWarning ?? emptyWarningSink;
    this.logger = options.logger;
  }

  resolveLocale(value: string | undefined): Locale {
    if (value === undefined) {
      return this.defaultLocale;
    }
    const normalized = value.trim().toUpperCase();
    if (normalized === 'EN' || normalized === 'RU') {
      return normalized;
    }
    const primaryTag = value.split(',')[0]?.trim().slice(0, 2).toUpperCase();
    if (primaryTag === 'EN' || primaryTag === 'RU') {
      return primaryTag;
    }
    this.emitWarning({ code: 'LOCALE', reason: 'UNSUPPORTED_LOCALE', locale: value });
    return this.defaultLocale;
  }

  translate(
    code: ErrorCode,
    locale: string | undefined,
    context: ErrorContext = {},
  ): LocalizedMessage {
    const requestedLocale = this.resolveLocale(locale);
    const requested = this.dictionaries[requestedLocale][code];
    if (requested === undefined) {
      this.emitWarning({ code, reason: 'MISSING_DICTIONARY', locale: requestedLocale });
    }
    const selected =
      requested ??
      this.dictionaries[this.defaultLocale][code] ??
      this.dictionaries.EN['SYSTEM.UNEXPECTED'] ??
      unexpectedFallback;
    const message = interpolate(selected.message, context, (parameter, reason) => {
      this.emitWarning({
        code,
        reason,
        locale: selected.locale,
        parameter,
      });
    });
    return {
      code,
      locale: selected.locale,
      message,
      version: selected.version,
    };
  }

  private emitWarning(warning: LocalizationWarning): void {
    this.onWarning(warning);
    if (this.logger === undefined) {
      return;
    }
    this.logger.log(
      createLogEvent({
        level: 'WARN',
        eventType: 'localization.warning',
        correlationId: 'localization',
        payload: {
          code: warning.code,
          reason: warning.reason,
          ...(warning.locale === undefined ? {} : { locale: warning.locale }),
          ...(warning.parameter === undefined ? {} : { parameter: warning.parameter }),
        },
      }),
    );
  }
}
