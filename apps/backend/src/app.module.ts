import 'reflect-metadata';
import { Module, type DynamicModule } from '@nestjs/common';
import { InfrastructureModule } from './infrastructure/infrastructure.module.js';
import type { AppRuntimeLike } from './infrastructure/bootstrap/runtime.js';
import { AuthModule } from './modules/auth.module.js';
import { FallbackController } from './presentation/http/controllers/fallback.controller.js';
import { HealthController } from './presentation/http/controllers/health.controller.js';
import { OAuthModule } from './modules/oauth.module.js';
import { PaymentsModule } from './modules/payments.module.js';
import { SessionsModule } from './modules/session.module.js';
import { StorageModule } from './modules/storage.module.js';
import { UsersModule } from './modules/user.module.js';
import { TaskModule } from './modules/task.module.js';
import { TaskResponseModule } from './modules/task-response.module.js';
import { AgreementModule } from './modules/agreement.module.js';
import { ConversationModule } from './modules/conversation.module.js';

@Module({
  controllers: [FallbackController],
})
class FallbackModule {}

@Module({})
export class AppModule {
  static forRoot(runtime: AppRuntimeLike): DynamicModule {
    return {
      module: AppModule,
      imports: [
        InfrastructureModule.forRoot(runtime),
        AuthModule,
        UsersModule,
        SessionsModule,
        OAuthModule,
        PaymentsModule,
        StorageModule,
        TaskModule,
        TaskResponseModule,
        AgreementModule,
        ConversationModule,
        FallbackModule,
      ],
      controllers: [HealthController],
    };
  }
}
