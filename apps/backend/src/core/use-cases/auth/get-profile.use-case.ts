import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import type { UserDto } from '@shared/dto/auth.js';
import { UserEntityService } from '../../domain/User/entities/user.entity.service.js';
import type { UserRepositoryPort } from '../../domain/User/repositories/user.repository.js';
import type { GetProfileCommand } from './get-profile.use-case.types.js';

export type { GetProfileCommand } from './get-profile.use-case.types.js';

export class GetProfileUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(command: GetProfileCommand): Promise<UserDto> {
    return this.unitOfWork.run(async () => {
      const user = await this.users.findById(command.userId);
      if (user === null) {
        throw new ApplicationError('AUTH.SESSION_EXPIRED');
      }
      return UserEntityService.toPublicUser(user);
    });
  }
}
