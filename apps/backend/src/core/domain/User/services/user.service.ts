import type { User } from '../entities/user.entity.js';
import type { UserPublicData } from '../entities/user.entity.types.js';

export class UserService {
  isEmailTaken(existing: User | null, email: string): boolean {
    return existing !== null && existing.matchesEmail(email);
  }

  toPublic(user: User): UserPublicData {
    return user.toPublic();
  }
}
