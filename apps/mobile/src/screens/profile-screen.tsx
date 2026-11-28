import type { AuthUser } from '../entities/user/mapper.js';

export interface ProfileScreenModel {
  readonly title: string;
  readonly user: AuthUser | null;
  readonly loading: boolean;
  readonly error: string | null;
}

export function createInitialProfileScreenModel(): ProfileScreenModel {
  return {
    title: 'Profile',
    user: null,
    loading: false,
    error: null,
  };
}

export function renderProfileScreen(model: ProfileScreenModel): string {
  const lines = [model.title];
  if (model.loading) {
    lines.push('Loading...');
    return lines.join('\n');
  }
  if (model.error !== null) {
    lines.push(`Error: ${model.error}`);
  }
  if (model.user !== null) {
    lines.push(`Email: ${model.user.email}`);
    lines.push(`Locale: ${model.user.locale}`);
  }
  return lines.join('\n');
}
