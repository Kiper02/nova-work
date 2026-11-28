import type { LoginAttempt } from '../features/auth/api/login.js';

export interface LoginScreenModel {
  readonly title: string;
  readonly email: string;
  readonly password: string;
  readonly loading: boolean;
  readonly error: string | null;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
}

export function createInitialLoginScreenModel(): LoginScreenModel {
  return {
    title: 'Sign in',
    email: '',
    password: '',
    loading: false,
    error: null,
    fieldErrors: {},
  };
}

export function applyLoginAttempt(
  model: LoginScreenModel,
  attempt: LoginAttempt,
): LoginScreenModel {
  if (attempt.ok) {
    return { ...model, loading: false, error: null, fieldErrors: {} };
  }
  return {
    ...model,
    loading: false,
    error: attempt.fieldErrors['form']?.[0] ?? model.error,
    fieldErrors: attempt.fieldErrors,
  };
}

export function renderLoginScreen(model: LoginScreenModel): string {
  const lines = [model.title];
  if (model.loading) {
    lines.push('Loading...');
  }
  if (model.error !== null) {
    lines.push(`Error: ${model.error}`);
  }
  lines.push(`Email: ${model.email}`);
  lines.push(`Password: ${model.password.length > 0 ? '***' : ''}`);
  return lines.join('\n');
}
