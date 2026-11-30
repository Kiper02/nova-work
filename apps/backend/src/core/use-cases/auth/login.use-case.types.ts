import type { UserDto } from '@shared/dto/auth.js';
import type { UserRepositoryPort } from '../../domain/User/repositories/user.repository.js';
import type { Session } from '../../domain/Session/entities/session.entity.js';
import type { DeviceContext } from '../../domain/Session/value-objects/device-context.js';
import type { PasswordHasherPort } from '../../ports/password-hasher.port.js';
import type { SessionStorePort } from '../../ports/session-store.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';

export interface LoginDeps {
  readonly users: UserRepositoryPort;
  readonly hasher: PasswordHasherPort;
  readonly sessionStore: SessionStorePort;
  readonly unitOfWork: IUnitOfWork;
  readonly ttlSeconds: number;
}

export interface LoginResult {
  readonly user: UserDto;
  readonly session: Session;
}

export interface LoginCommand {
  readonly input: unknown;
  readonly device: DeviceContext;
}
