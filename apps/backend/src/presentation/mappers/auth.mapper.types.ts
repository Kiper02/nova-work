import type { LoginRequestSchema, RegisterRequestSchema } from '@shared/schemas/auth.js';

export type RegisterRequest = ReturnType<typeof RegisterRequestSchema.parse>;
export type LoginRequest = ReturnType<typeof LoginRequestSchema.parse>;
