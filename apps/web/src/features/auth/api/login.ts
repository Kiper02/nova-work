import type { ZodType } from 'zod';
import { clientErrorMessage } from '../../../shared/api/typed-request.js';
import { useZodForm } from '../../../shared/forms/use-zod-form.js';
import type { AuthApi, LoginInput, LoginResult } from '../../../entities/user/api/auth-api.js';

export interface LoginFeatureOptions {
  readonly api: AuthApi;
  readonly schema: ZodType<LoginInput>;
  readonly onError: (message: string) => void;
}

export interface LoginAttempt {
  readonly ok: boolean;
  readonly result?: LoginResult;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
}

export interface LoginFeature {
  submit(input: unknown): Promise<LoginAttempt>;
}

export function createLoginFeature(options: LoginFeatureOptions): LoginFeature {
  const form = useZodForm(options.schema);
  return {
    async submit(input: unknown): Promise<LoginAttempt> {
      const validation = form.validate(input);
      if (!validation.success || validation.data === undefined) {
        return { ok: false, fieldErrors: validation.fieldErrors };
      }
      try {
        const result = await options.api.login(validation.data);
        return { ok: true, result, fieldErrors: {} };
      } catch (error) {
        options.onError(clientErrorMessage(error));
        return { ok: false, fieldErrors: {} };
      }
    },
  };
}

export async function login(options: LoginFeatureOptions, input: unknown): Promise<LoginAttempt> {
  return createLoginFeature(options).submit(input);
}
