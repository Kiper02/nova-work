import { randomUUID } from 'node:crypto';
import type { UserRepositoryPort } from '../../../../core/domain/User/repositories/user.repository.js';
import { UserEntityService } from '../../../../core/domain/User/entities/user.entity.service.js';
import type {
  OAuthUser,
  OAuthUserRepositoryPort,
} from '../../../../core/use-cases/auth/oauth-sign-in.use-case.types.js';

function toOAuthUser(user: {
  readonly id: string;
  readonly email: string;
  readonly locale: 'EN' | 'RU';
}): OAuthUser {
  return { id: user.id, email: user.email, locale: user.locale };
}

export class OAuthUserRepositoryAdapter implements OAuthUserRepositoryPort {
  constructor(private readonly users: UserRepositoryPort) {}

  async findById(id: string): Promise<OAuthUser | null> {
    const user = await this.users.findById(id);
    return user === null ? null : toOAuthUser(user);
  }

  async findByEmail(email: string): Promise<OAuthUser | null> {
    const user = await this.users.findByEmail(email);
    return user === null ? null : toOAuthUser(user);
  }

  async save(user: OAuthUser): Promise<void> {
    const existing = await this.users.findByEmail(user.email);
    await this.users.save(
      UserEntityService.createUser({
        id: existing?.id ?? user.id,
        email: user.email,
        passwordHash: existing?.passwordHash ?? `oauth:${randomUUID()}`,
        locale: user.locale,
        ...(existing === null ? {} : { createdAt: existing.createdAt }),
      }),
    );
  }
}
