import type { User } from '../entities/user.entity.js';
import type { MaybePromise } from './user.repository.types.js';

export type { MaybePromise } from './user.repository.types.js';

export abstract class UserRepositoryPort {
  abstract findByEmail(email: string): MaybePromise<User | null>;
  abstract findById(id: string): MaybePromise<User | null>;
  abstract save(user: User): MaybePromise<User>;
  abstract remove(id: string): MaybePromise<boolean>;
  abstract list(): MaybePromise<readonly User[]>;
}
