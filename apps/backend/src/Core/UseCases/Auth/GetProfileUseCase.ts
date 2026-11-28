import { ApplicationError } from '../../Domain/Shared/Exceptions/ApplicationError.js';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import type { UserDto } from '@shared/dto/auth.js';
import { toPublicUser } from '../../Domain/User/Entities/User.js';
import type { UserRepositoryPort } from '../../Domain/User/Repositories/UserRepository.js';

export class GetProfileUseCase {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(userId: string): Promise<UserDto> {
    return this.unitOfWork.run(() => {
      const user = this.users.findById(userId);
      if (user === null) {
        throw new ApplicationError('AUTH.SESSION_EXPIRED');
      }
      return toPublicUser(user);
    });
  }
}
