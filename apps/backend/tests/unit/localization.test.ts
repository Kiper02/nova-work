import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '../../src/core/domain/Shared/exceptions/error-code.js';
import {
  LocalizationService,
  interpolate,
} from '../../src/presentation/locales/localization.service.js';
import type { LocalizationWarning } from '../../src/presentation/locales/localization.service.types.js';
import { enDictionary } from '../../src/presentation/locales/en.js';
import { ruDictionary } from '../../src/presentation/locales/ru.js';
import type { LogEvent } from '../../src/core/domain/Shared/events/log-event.js';
import type { LoggerPort } from '../../src/core/ports/logger-port.port.js';
import { LoggerService } from '../../src/infrastructure/adapters/logging/logger.service.js';
import {
  changeLocaleRequestSchema,
  localeInputSchema,
  parseAcceptLanguage,
} from '@shared/schemas/locale.js';

describe('localization dictionaries', () => {
  it('covers every error code in Russian and English', () => {
    for (const code of ERROR_CODES) {
      for (const [locale, dictionary] of [
        ['EN', enDictionary],
        ['RU', ruDictionary],
      ] as const) {
        const entry = dictionary[code];
        expect(entry).toBeDefined();
        expect(entry?.code).toBe(code);
        expect(entry?.locale).toBe(locale);
        expect(entry?.message.length).toBeGreaterThan(0);
        expect(entry?.version).toBeGreaterThan(0);
      }
    }
  });

  it('interpolates typed context values', () => {
    expect(interpolate('Field {field} has limit {limit}', { field: 'email', limit: 8 })).toBe(
      'Field email has limit 8',
    );
    expect(
      new LocalizationService().translate('SYSTEM.VALIDATION_FAILED', 'EN', { field: 'email' })
        .message,
    ).toBe('Invalid request: email.');
  });

  it('warns about unsupported locales and missing parameters', () => {
    const warnings: LocalizationWarning[] = [];
    const service = new LocalizationService({
      defaultLocale: 'RU',
      onWarning: (warning) => {
        warnings.push(warning);
      },
    });

    expect(service.translate('AUTH.INVALID_CREDENTIALS', 'FR').locale).toBe('RU');
    expect(service.translate('SYSTEM.VALIDATION_FAILED', 'EN').message).toBe(
      'Invalid request: {field}.',
    );
    expect(warnings).toContainEqual({
      code: 'LOCALE',
      reason: 'UNSUPPORTED_LOCALE',
      locale: 'FR',
    });
    expect(warnings).toContainEqual({
      code: 'SYSTEM.VALIDATION_FAILED',
      reason: 'MISSING_PARAMETER',
      locale: 'EN',
      parameter: 'field',
    });
  });

  it('falls back with a warning when a dictionary entry is missing', () => {
    const warnings: LocalizationWarning[] = [];
    const events: LogEvent[] = [];
    const logger: LoggerPort = new LoggerService();
    logger.subscribe({
      name: 'test-capture',
      onLog: (event) => {
        events.push(event);
      },
    });
    const service = new LocalizationService({
      defaultLocale: 'EN',
      onWarning: (warning) => {
        warnings.push(warning);
      },
      logger,
      dictionaries: {
        EN: {
          'SYSTEM.VALIDATION_FAILED': {
            code: 'SYSTEM.VALIDATION_FAILED',
            locale: 'EN',
            message: 'Invalid request: {field}.',
            version: 1,
          },
        },
        RU: {},
      },
    });

    const fallback = service.translate('SYSTEM.NOT_FOUND', 'RU');
    expect(fallback.code).toBe('SYSTEM.NOT_FOUND');
    expect(fallback.message).toBe('An unexpected error occurred. Please try again later.');
    expect(warnings).toContainEqual({
      code: 'SYSTEM.NOT_FOUND',
      reason: 'MISSING_DICTIONARY',
      locale: 'RU',
    });
    expect(events.some((event) => event.eventType === 'localization.warning')).toBe(true);
    expect(events.every((event) => event.level === 'WARN')).toBe(true);
  });
});

describe('shared locale schemas', () => {
  it('normalizes locale input and rejects unsupported values', () => {
    expect(localeInputSchema.parse(' ru ')).toBe('RU');
    expect(changeLocaleRequestSchema.parse({ locale: 'en' }).locale).toBe('EN');
    expect(changeLocaleRequestSchema.parse({}).locale).toBe('EN');
    expect(changeLocaleRequestSchema.safeParse({ locale: 'DE' }).success).toBe(false);
  });

  it('selects the highest-quality supported Accept-Language tag', () => {
    expect(parseAcceptLanguage('de;q=0.9, ru-RU;q=0.8, en;q=0.5')).toBe('RU');
    expect(parseAcceptLanguage('fr-FR, de')).toBeUndefined();
    expect(parseAcceptLanguage(undefined)).toBeUndefined();
  });
});
