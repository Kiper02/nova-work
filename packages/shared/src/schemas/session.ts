import { z } from 'zod';
import { ClientTypeSchema } from './auth.js';

export const PublicSessionDtoSchema = z.object({
  id: z.string().uuid(),
  deviceType: ClientTypeSchema,
  ip: z.string().min(1),
  userAgent: z.string().min(1),
  createdAt: z.string().datetime(),
  lastActivityAt: z.string().datetime(),
});

export const PublicSessionListDtoSchema = z.array(PublicSessionDtoSchema);
