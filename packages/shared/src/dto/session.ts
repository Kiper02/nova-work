import { z } from 'zod';
import { PublicSessionDtoSchema, PublicSessionListDtoSchema } from '../schemas/session.js';

export type PublicSessionDto = z.infer<typeof PublicSessionDtoSchema>;
export type PublicSessionListDto = z.infer<typeof PublicSessionListDtoSchema>;
