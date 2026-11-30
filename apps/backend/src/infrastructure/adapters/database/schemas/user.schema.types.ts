import type { UserLocale } from '../../../../core/domain/User/entities/user.entity.types.js';

export interface UserSchemaInput {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly locale: UserLocale;
  readonly createdAt: string;
  readonly updatedAt: string;
}
