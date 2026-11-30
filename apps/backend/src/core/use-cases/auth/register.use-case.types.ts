import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import type { UserLocale } from '../../domain/User/entities/user.entity.types.js';
import type { UserRepositoryPort } from '../../domain/User/repositories/user.repository.js';
import type { PasswordHasherPort } from '../../ports/password-hasher.port.js';

export interface RegisterUserDeps {
  readonly users: UserRepositoryPort;
  readonly hasher: PasswordHasherPort;
  readonly unitOfWork: IUnitOfWork;
  readonly defaultLocale: UserLocale;
}
