import { z } from 'zod';
import type { ErrorContextDto } from '../dto/common';

export const ErrorContextSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean(), z.null()]),
);

export const ApiErrorEnvelopeSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  context: ErrorContextSchema.optional(),
  correlationId: z.string().min(1),
});

export interface ApiErrorEnvelope {
  readonly code: string;
  readonly message: string;
  readonly context?: ErrorContextDto;
  readonly correlationId: string;
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  return ApiErrorEnvelopeSchema.safeParse(value).success;
}
