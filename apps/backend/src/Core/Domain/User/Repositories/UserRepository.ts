import type { User } from '../Entities/User.js';

export interface UserRepositoryPort {
  findByEmail(email: string): User | null;
  findById(id: string): User | null;
  save(user: User): User;
  remove(id: string): boolean;
  list(): readonly User[];
}
