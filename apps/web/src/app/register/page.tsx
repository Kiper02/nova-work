import { loginSchema, registerSchema } from '@shared/schemas/auth.js';
import type { AuthApi } from '../../entities/user/api/auth-api.js';
import type { QueryClient } from '../../shared/query/query-provider.js';
import { useAuth } from '../../features/auth/model/use-auth.js';
import { Button } from '../../shared/ui/button.js';
import { FormField } from '../../shared/ui/form-field.js';
import { Input } from '../../shared/ui/input.js';

export interface RegisterPageDependencies {
  readonly api: AuthApi;
  readonly client: QueryClient;
  readonly onError: (message: string) => void;
}

export interface RegisterPageModel {
  readonly route: '/register';
  readonly title: string;
  readonly fields: readonly (ReturnType<typeof FormField> | ReturnType<typeof Input>)[];
  readonly submitButton: ReturnType<typeof Button>;
  submit(input: unknown): Promise<unknown>;
}

export function createRegisterPage(dependencies: RegisterPageDependencies): RegisterPageModel {
  const auth = useAuth({
    api: dependencies.api,
    client: dependencies.client,
    loginSchema,
    registerSchema,
    onError: dependencies.onError,
  });
  return {
    route: '/register',
    title: 'Create account',
    fields: [
      FormField({ name: 'email', label: 'Email' }),
      Input({ name: 'email', label: 'Email', type: 'email' }),
      FormField({ name: 'password', label: 'Password' }),
      Input({ name: 'password', label: 'Password', type: 'password' }),
    ],
    submitButton: Button({ label: 'Register', type: 'submit' }),
    submit: (input: unknown) => auth.signUp(input),
  };
}
