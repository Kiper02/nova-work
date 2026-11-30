import type { UserInput, UserPublicData } from './user.entity.types.js';
import { User } from './user.entity.js';

export class UserEntityService {
  static createUser(input: UserInput): User {
    return new User(input);
  }

  static toPublicUser(user: User): UserPublicData {
    return user.toPublic();
  }
}
