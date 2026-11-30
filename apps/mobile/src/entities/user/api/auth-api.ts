import type { IHttpClient } from '@shared/contracts/http-client.port.js';
import type { LoginSessionDto } from '@shared/dto/auth.js';
import {
  LoginResponseDtoSchema,
  UserDtoSchema,
  mobileLoginSchema,
  registerSchema,
} from '@shared/schemas/auth.js';
import { z } from 'zod';
import { getMobileHttpClient } from '../../../shared/api/client.js';
import { mapAuthUserDto, type AuthUser } from '../mapper.js';

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof mobileLoginSchema>;

export interface LoginResult {
  readonly user: AuthUser;
  readonly session: LoginSessionDto;
}

export class AuthApi {
  constructor(private readonly http: IHttpClient) {}

  async register(input: RegisterInput): Promise<AuthUser> {
    const payload = UserDtoSchema.parse(
      await this.http.post('/auth/register', {
        email: input.email,
        password: input.password,
        ...(input.locale === undefined ? {} : { locale: input.locale }),
      }),
    );
    return mapAuthUserDto(payload);
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const payload = LoginResponseDtoSchema.parse(
      await this.http.post('/auth/login', {
        email: input.email,
        password: input.password,
        clientType: input.clientType,
      }),
    );
    return { user: mapAuthUserDto(payload.user), session: payload.session };
  }

  async me(): Promise<AuthUser> {
    return mapAuthUserDto(UserDtoSchema.parse(await this.http.get('/auth/me')));
  }

  async logout(): Promise<void> {
    await this.http.post('/auth/logout');
  }
}

export const authApi = new AuthApi(getMobileHttpClient());
