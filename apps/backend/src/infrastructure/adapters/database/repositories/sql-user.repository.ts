import type { DataSource } from 'typeorm';
import { DomainError } from '../../../../core/domain/Shared/exceptions/domain-error.js';
import type { User } from '../../../../core/domain/User/entities/user.entity.js';
import type { UserRepositoryPort } from '../../../../core/domain/User/repositories/user.repository.js';
import { UserEntity } from '../entities/user.entity.js';
import { UserSchema } from '../schemas/user.schema.js';
import { UserMapper } from '../mappers/user.mapper.js';

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const directCode = Reflect.get(error, 'code');
  const driverError = Reflect.get(error, 'driverError');
  const driverCode =
    typeof driverError === 'object' && driverError !== null
      ? Reflect.get(driverError, 'code')
      : undefined;
  return directCode === '23505' || driverCode === '23505';
}

export class SqlUserRepository implements UserRepositoryPort {
  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(UserEntity);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.repository.findOneBy({ email: UserSchema.normalizeEmail(email) });
    return row === null ? null : UserMapper.fromEntity(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.repository.findOneBy({ id });
    return row === null ? null : UserMapper.fromEntity(row);
  }

  async save(user: User): Promise<User> {
    const record = UserMapper.toPersistence(user);
    const existing = await this.findByEmail(record.email);
    if (existing !== null && existing.id !== record.id) {
      throw new DomainError('AUTH.EMAIL_ALREADY_EXISTS', { field: 'email' });
    }
    try {
      const saved = await this.repository.save(UserMapper.toEntity(user));
      return UserMapper.fromEntity(saved);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DomainError('AUTH.EMAIL_ALREADY_EXISTS', { field: 'email' });
      }
      throw error;
    }
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.repository.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  async list(): Promise<readonly User[]> {
    const rows = await this.repository.find();
    return rows.map((row) => UserMapper.fromEntity(row));
  }
}
