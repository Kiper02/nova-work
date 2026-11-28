import { z } from 'zod';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '../constants/index.js';

export const localeSchema = z.enum(SUPPORTED_LOCALES);

export const localeInputSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(localeSchema);

export const changeLocaleRequestSchema = z.object({
  locale: localeInputSchema.default(DEFAULT_LOCALE),
});

export const localeResponseSchema = z.object({
  locale: localeSchema,
});

export const LocaleSchema = localeSchema;
export const LocaleInputSchema = localeInputSchema;
export const ChangeLocaleRequestSchema = changeLocaleRequestSchema;
export const LocaleResponseSchema = localeResponseSchema;

export type ChangeLocaleRequest = z.infer<typeof changeLocaleRequestSchema>;
export type LocaleResponse = z.infer<typeof localeResponseSchema>;

export function parseAcceptLanguage(value: string | undefined): Locale | undefined {
  if (value === undefined) {
    return undefined;
  }
  const candidates = value
    .split(',')
    .map((part) => {
      const [tag, ...parameters] = part.trim().split(';');
      const qualityParameter = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.startsWith('q='));
      const quality = qualityParameter === undefined ? 1 : Number(qualityParameter.slice(2));
      return {
        locale: (tag ?? '').slice(0, 2).toUpperCase(),
        quality,
      };
    })
    .filter((candidate) => Number.isFinite(candidate.quality) && candidate.quality > 0)
    .sort((left, right) => right.quality - left.quality);
  for (const candidate of candidates) {
    if (candidate.locale === 'EN' || candidate.locale === 'RU') {
      return candidate.locale;
    }
  }
  return undefined;
}
