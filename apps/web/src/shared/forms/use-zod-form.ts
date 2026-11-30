'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import { z } from 'zod';

export interface ZodFormOptions<TValues extends FieldValues> {
  readonly resolver: Resolver<TValues>;
}

export function zodFormOptions<TSchema extends z.ZodType>(
  schema: TSchema,
): ZodFormOptions<z.input<TSchema>> {
  return {
    resolver: zodResolver(schema) as unknown as Resolver<z.input<TSchema>>,
  };
}

export const useZodForm = zodFormOptions;
