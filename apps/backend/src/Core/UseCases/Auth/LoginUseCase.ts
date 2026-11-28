import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { LoginRequestSchema } from '@shared/schemas/auth.js';
import type { UserDto } from '@shared/dto/auth.js';
import { toPublicUser } from '../../Domain/User/Entities/User.js';
import type { UserRepositoryPort } from '../../Domain/User/Repositories/UserRepository.js';
import { createSession, type Session } from '../../Domain/Session/Entities/Session.js';
import type { DeviceContext } from '../../Domain/Session/ValueObjects/DeviceContext.js';
import type { PasswordHasherPort } from '../../Ports/PasswordHasherPort.js';
import type { SessionStorePort } from '../../Ports/SessionStorePort.js';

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

export class LoginUseCase {
  constructor(private readonly deps: LoginDeps) {}

  async execute(input: unknown, device: DeviceContext): Promise<LoginResult> {
    const parsed = LoginRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
    const { email, password, clientType } = parsed.data;
    try {
      return await this.deps.unitOfWork.run(async () => {
        const user = this.deps.users.findByEmail(email);
        if (user === null) {
          throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
        }
        const valid = await this.deps.hasher.verify(password, user.passwordHash);
        if (!valid) {
          throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
        }
        const session = createSession({
          sessionId: randomUUID(),
          userId: user.id,
          expiresAt: new Date(Date.now() + this.deps.ttlSeconds * 1000).toISOString(),
          locale: device.locale,
          device: { ...device, clientType },
        });
        await this.deps.sessionStore.save(session);
        return { user: toPublicUser(user), session };
      });
    } catch (error) {
      if (error instanceof ApplicationError) {
        throw error;
      }
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
  }
}
