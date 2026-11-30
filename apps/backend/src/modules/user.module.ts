import { Module } from '@nestjs/common';
import { ChangeLocaleUseCase } from '../core/use-cases/user/change-locale.use-case.js';
import { UsersController } from '../presentation/http/controllers/user.controller.js';
import type { AppContext } from './app-context.js';
import { UNIT_OF_WORK, USERS } from './tokens.js';

export function getUserRepository(context: AppContext) {
  return context.users;
}

@Module({
  controllers: [UsersController],
  providers: [
    {
      provide: ChangeLocaleUseCase,
      inject: [USERS, UNIT_OF_WORK],
      useFactory: (
        users: ConstructorParameters<typeof ChangeLocaleUseCase>[0],
        unitOfWork: ConstructorParameters<typeof ChangeLocaleUseCase>[1],
      ) => new ChangeLocaleUseCase(users, unitOfWork),
    },
  ],
  exports: [ChangeLocaleUseCase],
})
export class UsersModule {}
