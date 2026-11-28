import type { User } from '../../../Core/Domain/User/Entities/User.js';
import { UserSchema } from '../Entities/User/UserSchema.js';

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
    return {
      id: record.id,
      email: record.email,
      passwordHash: record.passwordHash,
      locale: record.locale,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}
