import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { LoginRequestSchema } from '@shared/schemas/auth.js';
import { UserEntityService } from '../../domain/User/entities/user.entity.service.js';
import { SessionEntityService } from '../../domain/Session/entities/session.entity.service.js';
import type { LoginDeps, LoginResult, LoginCommand } from './login.use-case.types.js';

export type { LoginDeps, LoginResult, LoginCommand } from './login.use-case.types.js';

export class LoginUseCase {
  constructor(private readonly deps: LoginDeps) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    const parsed = LoginRequestSchema.safeParse(command.input);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
    const { email, password, clientType } = parsed.data;
    try {
      return await this.deps.unitOfWork.run(async () => {
        const user = await this.deps.users.findByEmail(email);
        if (user === null) {
          throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
        }
        const valid = await this.deps.hasher.verify(password, user.passwordHash);
        if (!valid) {
          throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
        }
        const session = SessionEntityService.createSession({
          sessionId: randomUUID(),
          userId: user.id,
          expiresAt: new Date(Date.now() + this.deps.ttlSeconds * 1000).toISOString(),
          locale: command.device.locale,
          device: { ...command.device, clientType },
        });
        await this.deps.sessionStore.save(session);
        return { user: UserEntityService.toPublicUser(user), session };
      });
    } catch (error) {
      if (error instanceof ApplicationError) {
        throw error;
      }
      throw new ApplicationError('AUTH.INVALID_CREDENTIALS');
    }
  }
}
