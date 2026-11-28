import type { AppContext } from './AppContext.js';
import { API_PREFIX } from '@shared/constants/index.js';
import { getUserRepository } from './UsersModule.js';
import { LoginUseCase } from '../Core/UseCases/Auth/LoginUseCase.js';
import { LogoutUseCase } from '../Core/UseCases/Auth/LogoutUseCase.js';
import { RegisterUserUseCase } from '../Core/UseCases/Auth/RegisterUserUseCase.js';
import { GetProfileUseCase } from '../Core/UseCases/Auth/GetProfileUseCase.js';
import { BcryptLikePasswordHasherAdapter } from '../Infrastructure/Gateways/PasswordHasherAdapter.js';
import { AuthController } from '../Presentation/Http/Controllers/AuthController.js';
import { SessionActivityMiddleware } from '../Presentation/Http/Interceptors/SessionActivityInterceptor.js';

export function registerAuthModule(context: AppContext): void {
  const users = getUserRepository(context);
  const hasher = new BcryptLikePasswordHasherAdapter();
  const unitOfWork = context.unitOfWork;
  const controller = new AuthController({
    context,
    registerUser: new RegisterUserUseCase({
      users,
      hasher,
      unitOfWork,
      defaultLocale: context.config.DEFAULT_LOCALE,
    }),
    login: new LoginUseCase({
      users,
      hasher,
      sessionStore: context.sessionStore,
      unitOfWork,
      ttlSeconds: context.config.SESSION_TTL_SECONDS,
    }),
    getProfile: new GetProfileUseCase(users, unitOfWork),
    logout: new LogoutUseCase(context.sessionStore, unitOfWork),
  });
  const activity = new SessionActivityMiddleware(context);

  context.routes.register('POST', `${API_PREFIX}/auth/register`, controller.register);
  context.routes.register('POST', `${API_PREFIX}/auth/login`, controller.login);
  context.routes.register('GET', `${API_PREFIX}/auth/me`, activity.wrap(controller.me));
  context.routes.register('POST', `${API_PREFIX}/auth/logout`, activity.wrap(controller.logout));
}

export class AuthModule {
  register(context: AppContext): void {
    registerAuthModule(context);
  }
}
