import type { ZodType } from 'zod';

export interface ZodFieldErrors {
  readonly [field: string]: readonly string[];
}

export interface ZodFormResult<T> {
  readonly success: boolean;
  readonly data?: T;
  readonly fieldErrors: ZodFieldErrors;
}

export interface ZodForm<T> {
  readonly schema: ZodType<T>;
  validate(input: unknown): ZodFormResult<T>;
}

export function useZodForm<T>(schema: ZodType<T>): ZodForm<T> {
  return {
    schema,
    validate(input: unknown): ZodFormResult<T> {
      const parsed = schema.safeParse(input);
      if (!parsed.success) {
        const fieldErrors: Record<string, string[]> = {};
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] ?? 'form');
          const messages = fieldErrors[field] ?? [];
          fieldErrors[field] = [...messages, issue.message];
        }
        return { success: false, fieldErrors };
      }
      return { success: true, data: parsed.data, fieldErrors: {} };
    },
  };
}
