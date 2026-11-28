import type { ZodType } from 'zod';
import type { AuthApi, LoginInput, RegisterInput } from '../../../entities/user/api/auth-api.js';
import { isAuthUser, type AuthUser } from '../../../entities/user/mapper.js';
import { createLoginFeature, type LoginAttempt } from '../api/login.js';
import { createRegisterFeature, type RegisterAttempt } from '../api/register.js';
import { queryKeys } from '../../../shared/query/query-key.factory.js';
import type { QueryClient } from '../../../shared/query/query-provider.js';
import { invalidateAfterMutation } from '../../../shared/query/invalidation.js';

export interface UseAuthOptions {
  readonly api: AuthApi;
  readonly client: QueryClient;
  readonly loginSchema: ZodType<LoginInput>;
  readonly registerSchema: ZodType<RegisterInput>;
  readonly onError: (message: string) => void;
}

export interface AuthFacade {
  signIn(input: unknown): Promise<LoginAttempt>;
  signUp(input: unknown): Promise<RegisterAttempt>;
  loadProfile(userId: string): Promise<AuthUser>;
}

export function useAuth(options: UseAuthOptions): AuthFacade {
  const login = createLoginFeature({
    api: options.api,
    schema: options.loginSchema,
    onError: options.onError,
  });
  const register = createRegisterFeature({
    api: options.api,
    schema: options.registerSchema,
    onError: options.onError,
  });
  return {
    async signIn(input: unknown): Promise<LoginAttempt> {
      const attempt = await login.submit(input);
      if (attempt.ok && attempt.result !== undefined) {
        invalidateAfterMutation(options.client, 'login', attempt.result.user.id);
        options.client.set(
          queryKeys.userProfile(attempt.result.user.id),
          attempt.result.user,
          isAuthUser,
        );
      }
      return attempt;
    },
    async signUp(input: unknown): Promise<RegisterAttempt> {
      const attempt = await register.submit(input);
      if (attempt.ok && attempt.user !== undefined) {
        invalidateAfterMutation(options.client, 'register', attempt.user.id);
      }
      return attempt;
    },
    loadProfile(userId: string): Promise<AuthUser> {
      return options.client.fetch(
        queryKeys.userProfile(userId),
        () => options.api.me(),
        isAuthUser,
      );
    },
  };
}
