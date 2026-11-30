import { z } from 'zod';
import {
  LoginRequestSchema,
  LoginResponseDtoSchema,
  LoginSessionDtoSchema,
  RegisterRequestSchema,
  UserDtoSchema,
  profileSchema,
} from '../schemas/auth';

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type UserDto = z.infer<typeof UserDtoSchema>;
export type ProfileDto = z.infer<typeof profileSchema>;
export type LoginSessionDto = z.infer<typeof LoginSessionDtoSchema>;
export type LoginResponseDto = z.infer<typeof LoginResponseDtoSchema>;
