import type { AppContext } from './AppContext.js';
import { TypeOrmLikeUserRepository } from '../Infrastructure/Persistence/Repositories/UserRepository.js';

const repositories = new WeakMap<AppContext, TypeOrmLikeUserRepository>();

export function getUserRepository(context: AppContext): TypeOrmLikeUserRepository {
  let repository = repositories.get(context);
  if (repository === undefined) {
    repository = new TypeOrmLikeUserRepository();
    repositories.set(context, repository);
  }
  return repository;
}

export function registerUsersModule(context: AppContext): void {
  getUserRepository(context);
}

export class UsersModule {
  register(context: AppContext): void {
    registerUsersModule(context);
  }
}
