import { z } from 'zod';
import { localeSchema } from './locale';

export const EmailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email()
  .transform((value) => value.toLowerCase());

export const PasswordSchema = z.string().min(8).max(128);

export const ClientTypeSchema = z.enum(['WEB', 'MOBILE']);

export const RegisterRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  locale: localeSchema.optional(),
});

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1).max(128),
  clientType: ClientTypeSchema,
});

export const loginSchema = LoginRequestSchema.extend({
  clientType: z.literal('WEB'),
});

export const mobileLoginSchema = LoginRequestSchema.extend({
  clientType: z.literal('MOBILE'),
});

export const registerSchema = RegisterRequestSchema;

export const UserDtoSchema = z.object({
  id: z.string().uuid(),
  email: EmailSchema,
  locale: localeSchema,
});

export const profileSchema = UserDtoSchema;

export const LoginSessionDtoSchema = z.object({
  expiresAt: z.string().datetime(),
  clientType: ClientTypeSchema,
  id: z.string().uuid().optional(),
  csrfToken: z.string().min(1).optional(),
});

export const LoginResponseDtoSchema = z.object({
  user: UserDtoSchema,
  session: LoginSessionDtoSchema,
});
