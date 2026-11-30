import { Module } from '@nestjs/common';
import { ListSessionsUseCase } from '../core/use-cases/session/list-sessions.use-case.js';
import { RevokeSessionUseCase } from '../core/use-cases/session/revoke-session.use-case.js';
import { SessionsController } from '../presentation/http/controllers/session.controller.js';
import { SESSION_STORE } from './tokens.js';

@Module({
  controllers: [SessionsController],
  providers: [
    {
      provide: ListSessionsUseCase,
      inject: [SESSION_STORE],
      useFactory: (
        sessionStore: ConstructorParameters<typeof ListSessionsUseCase>[0]['sessionStore'],
      ) => new ListSessionsUseCase({ sessionStore }),
    },
    {
      provide: RevokeSessionUseCase,
      inject: [SESSION_STORE],
      useFactory: (
        sessionStore: ConstructorParameters<typeof RevokeSessionUseCase>[0]['sessionStore'],
      ) => new RevokeSessionUseCase({ sessionStore }),
    },
  ],
  exports: [ListSessionsUseCase, RevokeSessionUseCase],
})
export class SessionsModule {}
