import type { FieldValues } from 'react-hook-form';
import type { ZodType } from 'zod';
import { zodFormOptions, type ZodFormOptions } from './use-zod-form';

export interface FormSchemas<LoginInput extends FieldValues, RegisterInput extends FieldValues> {
  readonly login: ZodType<LoginInput>;
  readonly register: ZodType<RegisterInput>;
}

export interface FormProvider<LoginInput extends FieldValues, RegisterInput extends FieldValues> {
  readonly loginForm: ZodFormOptions<LoginInput>;
  readonly registerForm: ZodFormOptions<RegisterInput>;
}

export function createFormProvider<
  LoginInput extends FieldValues,
  RegisterInput extends FieldValues,
>(schemas: FormSchemas<LoginInput, RegisterInput>): FormProvider<LoginInput, RegisterInput> {
  return {
    loginForm: zodFormOptions(schemas.login),
    registerForm: zodFormOptions(schemas.register),
  };
}
