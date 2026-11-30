import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQueryParams = z.infer<typeof paginationQuerySchema>;

export const paginationMetaSchema = z
  .object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
  })
  .strict();

export type PaginationMetaSchema = z.infer<typeof paginationMetaSchema>;

export function paginatedDtoSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z
    .object({
      data: z.array(dataSchema),
      meta: paginationMetaSchema,
    })
    .strict();
}

export type PaginatedDtoSchema<T extends z.ZodTypeAny> = z.infer<
  ReturnType<typeof paginatedDtoSchema<T>>
>;
