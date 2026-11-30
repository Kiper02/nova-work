import { UserEntityService } from '../../../../core/domain/User/entities/user.entity.service.js';
import type { User } from '../../../../core/domain/User/entities/user.entity.js';
import { UserEntity } from '../entities/user.entity.js';
import { UserSchema } from '../schemas/user.schema.js';

export class UserMapper {
  static toPersistence(user: User): UserSchema {
    return new UserSchema({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      locale: user.locale,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }

  static toDomain(record: UserSchema): User {
    return UserEntityService.createUser({
      id: record.id,
      email: record.email,
      passwordHash: record.passwordHash,
      locale: record.locale,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  static toEntity(user: User): UserEntity {
    const record = UserMapper.toPersistence(user);
    return {
      id: record.id,
      email: record.email,
      passwordHash: record.passwordHash,
      locale: record.locale,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    };
  }

  static fromEntity(entity: UserEntity): User {
    return UserEntityService.createUser({
      id: entity.id,
      email: entity.email,
      passwordHash: entity.passwordHash,
      locale: entity.locale,
      createdAt: UserSchema.utcTimestamp(entity.createdAt.toISOString(), 'createdAt'),
      updatedAt: UserSchema.utcTimestamp(entity.updatedAt.toISOString(), 'updatedAt'),
    });
  }
}
