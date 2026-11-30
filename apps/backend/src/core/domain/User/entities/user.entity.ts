import type { UserInput, UserLocale, UserPublicData } from './user.entity.types.js';

export type { UserLocale, UserPublicData, UserInput } from './user.entity.types.js';
export { UserEntityService } from './user.entity.service.js';

export class User {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(input: UserInput) {
    const timestamp = new Date().toISOString();
    this.id = input.id;
    this.email = input.email;
    this.passwordHash = input.passwordHash;
    this.locale = input.locale;
    this.createdAt = input.createdAt ?? timestamp;
    this.updatedAt = input.updatedAt ?? this.createdAt;
  }

  matchesEmail(email: string): boolean {
    return this.email.trim().toLowerCase() === email.trim().toLowerCase();
  }

  toPublic(): UserPublicData {
    return {
      id: this.id,
      email: this.email,
      locale: this.locale,
    };
  }
}
