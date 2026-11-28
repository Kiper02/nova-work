import type { ZodType } from 'zod';
import { clientErrorMessage } from '../../../shared/api/typed-request.js';
import { useZodForm } from '../../../shared/forms/use-zod-form.js';
import type { AuthApi, RegisterInput } from '../../../entities/user/api/auth-api.js';
import type { AuthUser } from '../../../entities/user/mapper.js';

export interface RegisterFeatureOptions {
  readonly api: AuthApi;
  readonly schema: ZodType<RegisterInput>;
  readonly onError: (message: string) => void;
}

export interface RegisterAttempt {
  readonly ok: boolean;
  readonly user?: AuthUser;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
}

export interface RegisterFeature {
  submit(input: unknown): Promise<RegisterAttempt>;
}

export function createRegisterFeature(options: RegisterFeatureOptions): RegisterFeature {
  const form = useZodForm(options.schema);
  return {
    async submit(input: unknown): Promise<RegisterAttempt> {
      const validation = form.validate(input);
      if (!validation.success || validation.data === undefined) {
        return { ok: false, fieldErrors: validation.fieldErrors };
      }
      try {
        const user = await options.api.register(validation.data);
        return { ok: true, user, fieldErrors: {} };
      } catch (error) {
        options.onError(clientErrorMessage(error));
        return { ok: false, fieldErrors: {} };
      }
    },
  };
}

export async function register(
  options: RegisterFeatureOptions,
  input: unknown,
): Promise<RegisterAttempt> {
  return createRegisterFeature(options).submit(input);
}
