import type { IHttpClient } from '@shared/contracts/http-client.port';
import type { LoginSessionDto } from '@shared/dto/auth';
import {
  LoginResponseDtoSchema,
  UserDtoSchema,
  loginSchema,
  registerSchema,
} from '@shared/schemas/auth';
import { z } from 'zod';
import { getWebHttpClient } from '../../../shared/api/client';
import { isAuthUser, mapAuthUserDto, type AuthUser } from '../mapper';

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;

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
    const payload = UserDtoSchema.parse(await this.http.get('/auth/me'));
    if (!isAuthUser(payload)) {
      throw new Error('Invalid auth user DTO');
    }
    return mapAuthUserDto(payload);
  }

  async logout(): Promise<void> {
    await this.http.post('/auth/logout');
    const client = getWebHttpClient();
    if (client === this.http) {
      client.clearCsrfToken();
    }
  }
}

export const authApi = new AuthApi(getWebHttpClient());
