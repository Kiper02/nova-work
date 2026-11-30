import { Module, type Provider } from '@nestjs/common';
import { BcryptLikePasswordHasherAdapter } from '../infrastructure/adapters/password/password-hasher.adapter.js';
import { GetProfileUseCase } from '../core/use-cases/auth/get-profile.use-case.js';
import { LoginUseCase } from '../core/use-cases/auth/login.use-case.js';
import { LogoutUseCase } from '../core/use-cases/auth/logout.use-case.js';
import { RegisterUserUseCase } from '../core/use-cases/auth/register.use-case.js';
import { AuthController } from '../presentation/http/controllers/auth.controller.js';
import { CONFIG, PASSWORD_HASHER, SESSION_STORE, UNIT_OF_WORK, USERS } from './tokens.js';

const useCases: readonly Provider[] = [
  { provide: PASSWORD_HASHER, useFactory: () => new BcryptLikePasswordHasherAdapter() },
  {
    provide: RegisterUserUseCase,
    inject: [USERS, PASSWORD_HASHER, UNIT_OF_WORK, CONFIG],
    useFactory: (
      users: ConstructorParameters<typeof RegisterUserUseCase>[0]['users'],
      hasher: ConstructorParameters<typeof RegisterUserUseCase>[0]['hasher'],
      unitOfWork: ConstructorParameters<typeof RegisterUserUseCase>[0]['unitOfWork'],
      config: { readonly DEFAULT_LOCALE: 'EN' | 'RU' },
    ) =>
      new RegisterUserUseCase({
        users,
        hasher,
        unitOfWork,
        defaultLocale: config.DEFAULT_LOCALE,
      }),
  },
  {
    provide: LoginUseCase,
    inject: [USERS, PASSWORD_HASHER, SESSION_STORE, UNIT_OF_WORK, CONFIG],
    useFactory: (
      users: ConstructorParameters<typeof LoginUseCase>[0]['users'],
      hasher: ConstructorParameters<typeof LoginUseCase>[0]['hasher'],
      sessionStore: ConstructorParameters<typeof LoginUseCase>[0]['sessionStore'],
      unitOfWork: ConstructorParameters<typeof LoginUseCase>[0]['unitOfWork'],
      config: { readonly SESSION_TTL_SECONDS: number },
    ) =>
      new LoginUseCase({
        users,
        hasher,
        sessionStore,
        unitOfWork,
        ttlSeconds: config.SESSION_TTL_SECONDS,
      }),
  },
  {
    provide: GetProfileUseCase,
    inject: [USERS, UNIT_OF_WORK],
    useFactory: (
      users: ConstructorParameters<typeof GetProfileUseCase>[0],
      unitOfWork: ConstructorParameters<typeof GetProfileUseCase>[1],
    ) => new GetProfileUseCase(users, unitOfWork),
  },
  {
    provide: LogoutUseCase,
    inject: [SESSION_STORE, UNIT_OF_WORK],
    useFactory: (
      sessionStore: ConstructorParameters<typeof LogoutUseCase>[0],
      unitOfWork: ConstructorParameters<typeof LogoutUseCase>[1],
    ) => new LogoutUseCase(sessionStore, unitOfWork),
  },
];

@Module({
  controllers: [AuthController],
  providers: [...useCases],
  exports: [PASSWORD_HASHER, RegisterUserUseCase, LoginUseCase, GetProfileUseCase, LogoutUseCase],
})
export class AuthModule {}
