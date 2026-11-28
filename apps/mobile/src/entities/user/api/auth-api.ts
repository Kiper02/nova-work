import type { Locale } from '../../../../../../packages/shared/src/constants/index.js';
import { TypedHttpClient } from '../../../shared/api/typed-request.js';
import { isAuthUser, mapAuthUserDto, type AuthUser } from '../mapper.js';

export interface RegisterInput {
  readonly email: string;
  readonly password: string;
  readonly locale?: Locale | undefined;
}

export interface LoginInput {
  readonly email: string;
  readonly password: string;
  readonly clientType: 'MOBILE';
}

export interface LoginSessionView {
  readonly expiresAt: string;
  readonly clientType: 'WEB' | 'MOBILE';
}

export interface LoginResult {
  readonly user: AuthUser;
  readonly session: LoginSessionView;
}

export interface AuthApi {
  register(input: RegisterInput): Promise<AuthUser>;
  login(input: LoginInput): Promise<LoginResult>;
  me(): Promise<AuthUser>;
}

function mapLoginResult(value: unknown): LoginResult {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Invalid login response');
  }
  const user = mapAuthUserDto(Reflect.get(value, 'user'));
  const rawSession = Reflect.get(value, 'session');
  if (typeof rawSession !== 'object' || rawSession === null || !isAuthUser(user)) {
    throw new Error('Invalid login response');
  }
  const expiresAt = Reflect.get(rawSession, 'expiresAt');
  const clientType = Reflect.get(rawSession, 'clientType');
  if (typeof expiresAt !== 'string' || (clientType !== 'WEB' && clientType !== 'MOBILE')) {
    throw new Error('Invalid login response');
  }
  return { user, session: { expiresAt, clientType } };
}

export function createAuthApi(http: TypedHttpClient): AuthApi {
  return {
    async register(input: RegisterInput): Promise<AuthUser> {
      const response = await http.post('/auth/register', {
        email: input.email,
        password: input.password,
        ...(input.locale === undefined ? {} : { locale: input.locale }),
      });
      return mapAuthUserDto(response);
    },
    async login(input: LoginInput): Promise<LoginResult> {
      const response = await http.post('/auth/login', {
        email: input.email,
        password: input.password,
        clientType: input.clientType,
      });
      return mapLoginResult(response);
    },
    async me(): Promise<AuthUser> {
      return mapAuthUserDto(await http.get('/auth/me'));
    },
  };
}
