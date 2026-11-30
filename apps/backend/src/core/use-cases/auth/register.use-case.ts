import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import { isAppError } from '../../domain/Shared/exceptions/app-error.js';
import { RegisterRequestSchema } from '@shared/schemas/auth.js';
import type { UserDto } from '@shared/dto/auth.js';
import { UserEntityService } from '../../domain/User/entities/user.entity.service.js';
import { UserService } from '../../domain/User/services/user.service.js';
import type { RegisterUserDeps } from './register.use-case.types.js';

export type { RegisterUserDeps } from './register.use-case.types.js';

function firstField(error: {
  readonly issues: readonly { readonly path: readonly (string | number)[] }[];
}): string {
  const path = error.issues[0]?.path;
  return path === undefined || path.length === 0 ? 'request' : String(path[0]);
}

export class RegisterUserUseCase {
  constructor(private readonly deps: RegisterUserDeps) {}

  async execute(input: unknown): Promise<UserDto> {
    const parsed = RegisterRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new ApplicationError('AUTH.REGISTRATION_REJECTED', {
        field: firstField(parsed.error),
      });
    }
    const { email, password, locale } = parsed.data;
    try {
      return await this.deps.unitOfWork.run(async (scope) => {
        const existing = await this.deps.users.findByEmail(email);
        if (new UserService().isEmailTaken(existing, email)) {
          throw new ApplicationError('AUTH.EMAIL_ALREADY_EXISTS');
        }
        const passwordHash = await this.deps.hasher.hash(password);
        const user = UserEntityService.createUser({
          id: randomUUID(),
          email,
          passwordHash,
          locale: locale ?? this.deps.defaultLocale,
        });
        scope.stage({
          name: `user.create:${user.id}`,
          apply: async () => {
            await this.deps.users.save(user);
          },
          rollback: async () => {
            await this.deps.users.remove(user.id);
          },
        });
        return new UserService().toPublic(user);
      });
    } catch (error) {
      if (isAppError(error) && error.code === 'AUTH.EMAIL_ALREADY_EXISTS') {
        throw new ApplicationError('AUTH.REGISTRATION_REJECTED');
      }
      if (error instanceof ApplicationError) {
        throw error;
      }
      throw new ApplicationError('AUTH.REGISTRATION_REJECTED');
    }
  }
}
