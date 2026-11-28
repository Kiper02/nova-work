import type { ZodType } from 'zod';
import { useZodForm, type ZodForm } from './use-zod-form.js';

export interface FormSchemas<LoginInput, RegisterInput> {
  readonly login: ZodType<LoginInput>;
  readonly register: ZodType<RegisterInput>;
}

export interface FormProvider<LoginInput, RegisterInput> {
  readonly loginForm: ZodForm<LoginInput>;
  readonly registerForm: ZodForm<RegisterInput>;
  validateLogin(input: unknown): ReturnType<ZodForm<LoginInput>['validate']>;
  validateRegister(input: unknown): ReturnType<ZodForm<RegisterInput>['validate']>;
}

export function createFormProvider<LoginInput, RegisterInput>(
  schemas: FormSchemas<LoginInput, RegisterInput>,
): FormProvider<LoginInput, RegisterInput> {
  const loginForm = useZodForm(schemas.login);
  const registerForm = useZodForm(schemas.register);
  return {
    loginForm,
    registerForm,
    validateLogin: (input) => loginForm.validate(input),
    validateRegister: (input) => registerForm.validate(input),
  };
}
