import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import { isAppError } from '../../Domain/Shared/Exceptions/AppError.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { RegisterRequestSchema } from '@shared/schemas/auth.js';
import type { UserDto } from '@shared/dto/auth.js';
import { createUser, toPublicUser, type UserLocale } from '../../Domain/User/Entities/User.js';
import type { UserRepositoryPort } from '../../Domain/User/Repositories/UserRepository.js';
import type { PasswordHasherPort } from '../../Ports/PasswordHasherPort.js';

export interface RegisterUserDeps {
  readonly users: UserRepositoryPort;
  readonly hasher: PasswordHasherPort;
  readonly unitOfWork: IUnitOfWork;
  readonly defaultLocale: UserLocale;
}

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
        if (this.deps.users.findByEmail(email) !== null) {
          throw new ApplicationError('AUTH.EMAIL_ALREADY_EXISTS');
        }
        const passwordHash = await this.deps.hasher.hash(password);
        const user = createUser({
          id: randomUUID(),
          email,
          passwordHash,
          locale: locale ?? this.deps.defaultLocale,
        });
        scope.stage({
          name: `user.create:${user.id}`,
          apply: () => {
            this.deps.users.save(user);
          },
          rollback: () => {
            this.deps.users.remove(user.id);
          },
        });
        return toPublicUser(user);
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
