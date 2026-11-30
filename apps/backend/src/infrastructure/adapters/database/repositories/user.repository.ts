import { DomainError } from '../../../../core/domain/Shared/exceptions/domain-error.js';
import type { User } from '../../../../core/domain/User/entities/user.entity.js';
import type { UserRepositoryPort } from '../../../../core/domain/User/repositories/user.repository.js';
import { UserMapper } from '../mappers/user.mapper.js';
import { UserSchema } from '../schemas/user.schema.js';

export class TypeOrmLikeUserRepository implements UserRepositoryPort {
  private readonly rows = new Map<string, UserSchema>();

  findByEmail(email: string): User | null {
    const normalized = UserSchema.normalizeEmail(email);
    for (const row of this.rows.values()) {
      if (row.email === normalized) {
        return UserMapper.toDomain(row);
      }
    }
    return null;
  }

  findById(id: string): User | null {
    const row = this.rows.get(id);
    return row === undefined ? null : UserMapper.toDomain(row);
  }

  save(user: User): User {
    const record = UserMapper.toPersistence(user);
    const existing = this.findByEmail(record.email);
    if (existing !== null && existing.id !== record.id) {
      throw new DomainError('AUTH.EMAIL_ALREADY_EXISTS', { field: 'email' });
    }
    this.rows.set(record.id, record);
    return UserMapper.toDomain(record);
  }

  remove(id: string): boolean {
    return this.rows.delete(id);
  }

  list(): readonly User[] {
    return [...this.rows.values()].map((row) => UserMapper.toDomain(row));
  }
}
