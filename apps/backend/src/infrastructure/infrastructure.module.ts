import 'reflect-metadata';
import {
  Global,
  Inject,
  Injectable,
  Module,
  type DynamicModule,
  type OnApplicationShutdown,
  type Provider,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { PaymentCacheInvalidationSubscriber } from '../core/domain/Payment/services/payment-cache-invalidation.js';
import { GlobalExceptionFilter } from '../presentation/http/filters/all-exceptions.filter.js';
import { LocalizationService } from '../presentation/locales/localization.service.js';
import type { AppContext } from '../modules/app-context.js';
import {
  AGREEMENT_REPOSITORY,
  APP_CONTEXT,
  CACHE,
  CACHE_KEY_REGISTRY,
  CONFIG,
  CONVERSATION_MESSAGE_REPOSITORY,
  DISPATCHER,
  LOGGER,
  LOCALIZATION,
  PAYMENT_CACHE_INVALIDATION,
  PAYMENT_GATEWAY,
  PAYMENT_REGISTRY,
  PAYMENT_REPOSITORY,
  RUNTIME,
  SESSION_STORE,
  STORAGE,
  TASK_REPOSITORY,
  TASK_RESPONSE_REPOSITORY,
  TRACKER,
  UNIT_OF_WORK,
  USERS,
} from '../modules/tokens.js';
import { TypeOrmLikeAgreementRepository } from './adapters/database/repositories/agreement.repository.js';
import { TypeOrmLikeConversationMessageRepository } from './adapters/database/repositories/conversation-message.repository.js';
import { TypeOrmLikeTaskRepository } from './adapters/database/repositories/task.repository.js';
import { TypeOrmLikeTaskResponseRepository } from './adapters/database/repositories/task-response.repository.js';
import type { AppRuntimeLike } from './bootstrap/runtime.js';

interface PaymentCacheInvalidationRegistration {
  readonly subscriber: PaymentCacheInvalidationSubscriber;
  readonly unsubscribe: () => void;
}

@Injectable()
class RuntimeLifecycle implements OnApplicationShutdown {
  constructor(
    @Inject(RUNTIME) private readonly runtime: AppRuntimeLike,
    @Inject(PAYMENT_CACHE_INVALIDATION)
    private readonly paymentInvalidation: PaymentCacheInvalidationRegistration,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    this.paymentInvalidation.unsubscribe();
    await this.runtime.close?.();
  }
}

function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) {
    throw new Error(`AppRuntimeLike.${name} is required`);
  }
  return value;
}

@Global()
@Module({})
export class InfrastructureModule {
  static forRoot(runtime: AppRuntimeLike): DynamicModule {
    const providers: Provider[] = [
      { provide: RUNTIME, useValue: runtime },
      { provide: CONFIG, useValue: runtime.config },
      { provide: LOGGER, useValue: runtime.logger },
      { provide: DISPATCHER, useValue: runtime.dispatcher },
      {
        provide: UNIT_OF_WORK,
        useFactory: () => required(runtime.unitOfWork, 'unitOfWork'),
      },
      {
        provide: SESSION_STORE,
        useFactory: () => required(runtime.sessionStore, 'sessionStore'),
      },
      {
        provide: CACHE,
        useFactory: () => required(runtime.cache, 'cache'),
      },
      {
        provide: CACHE_KEY_REGISTRY,
        useFactory: () => required(runtime.cacheKeyRegistry, 'cacheKeyRegistry'),
      },
      {
        provide: STORAGE,
        useFactory: () => required(runtime.storage, 'storage'),
      },
      {
        provide: USERS,
        useFactory: () => required(runtime.users, 'users'),
      },
      {
        provide: PAYMENT_REGISTRY,
        inject: [RUNTIME],
        useFactory: (current: AppRuntimeLike) => required(current.payments, 'payments').registry,
      },
      {
        provide: PAYMENT_REPOSITORY,
        inject: [RUNTIME],
        useFactory: (current: AppRuntimeLike) => required(current.payments, 'payments').repository,
      },
      {
        provide: PAYMENT_GATEWAY,
        inject: [RUNTIME],
        useFactory: (current: AppRuntimeLike) => required(current.payments, 'payments').gateway,
      },
      {
        provide: TASK_REPOSITORY,
        inject: [UNIT_OF_WORK, DISPATCHER],
        useFactory: (
          unitOfWork: NonNullable<AppRuntimeLike['unitOfWork']>,
          dispatcher: AppRuntimeLike['dispatcher'],
        ) => new TypeOrmLikeTaskRepository([], [], unitOfWork, dispatcher),
      },
      {
        provide: TASK_RESPONSE_REPOSITORY,
        inject: [UNIT_OF_WORK, DISPATCHER],
        useFactory: (
          unitOfWork: NonNullable<AppRuntimeLike['unitOfWork']>,
          dispatcher: AppRuntimeLike['dispatcher'],
        ) => new TypeOrmLikeTaskResponseRepository([], unitOfWork, dispatcher),
      },
      {
        provide: AGREEMENT_REPOSITORY,
        inject: [UNIT_OF_WORK, DISPATCHER],
        useFactory: (
          unitOfWork: NonNullable<AppRuntimeLike['unitOfWork']>,
          dispatcher: AppRuntimeLike['dispatcher'],
        ) => new TypeOrmLikeAgreementRepository([], [], unitOfWork, dispatcher),
      },
      {
        provide: CONVERSATION_MESSAGE_REPOSITORY,
        inject: [UNIT_OF_WORK, DISPATCHER],
        useFactory: (
          unitOfWork: NonNullable<AppRuntimeLike['unitOfWork']>,
          dispatcher: AppRuntimeLike['dispatcher'],
        ) => new TypeOrmLikeConversationMessageRepository([], unitOfWork, dispatcher),
      },
      { provide: TRACKER, useValue: runtime.tracker },
      {
        provide: LOCALIZATION,
        inject: [CONFIG, LOGGER],
        useFactory: (config: AppRuntimeLike['config'], logger: AppRuntimeLike['logger']) =>
          new LocalizationService({ defaultLocale: config.DEFAULT_LOCALE, logger }),
      },
      { provide: LocalizationService, useExisting: LOCALIZATION },
      {
        provide: APP_CONTEXT,
        inject: [CONFIG, LOGGER, LOCALIZATION, DISPATCHER, UNIT_OF_WORK, SESSION_STORE, USERS],
        useFactory: (
          config: AppRuntimeLike['config'],
          logger: AppRuntimeLike['logger'],
          localization: LocalizationService,
          dispatcher: AppRuntimeLike['dispatcher'],
          unitOfWork: NonNullable<AppRuntimeLike['unitOfWork']>,
          sessionStore: NonNullable<AppRuntimeLike['sessionStore']>,
          users: NonNullable<AppRuntimeLike['users']>,
        ): AppContext => ({
          config,
          logger,
          localization,
          dispatcher,
          unitOfWork,
          sessionStore,
          users,
        }),
      },
      {
        provide: GlobalExceptionFilter,
        inject: [LOCALIZATION, CONFIG, LOGGER, TRACKER],
        useFactory: (
          localization: LocalizationService,
          config: AppRuntimeLike['config'],
          logger: AppRuntimeLike['logger'],
          tracker: AppRuntimeLike['tracker'],
        ) =>
          new GlobalExceptionFilter({
            localization,
            defaultLocale: config.DEFAULT_LOCALE,
            logger,
            ...(tracker === undefined ? {} : { tracker }),
          }),
      },
      { provide: APP_FILTER, useExisting: GlobalExceptionFilter },
      {
        provide: PAYMENT_CACHE_INVALIDATION,
        inject: [DISPATCHER, CACHE, CACHE_KEY_REGISTRY],
        useFactory: (
          dispatcher: AppRuntimeLike['dispatcher'],
          cache: NonNullable<AppRuntimeLike['cache']>,
          registry: NonNullable<AppRuntimeLike['cacheKeyRegistry']>,
        ): PaymentCacheInvalidationRegistration => {
          const subscriber = new PaymentCacheInvalidationSubscriber(cache, registry);
          const unsubscribe = dispatcher.subscribe((event) => {
            subscriber.onEvent(event);
          });
          return { subscriber, unsubscribe };
        },
      },
      RuntimeLifecycle,
    ];

    return {
      module: InfrastructureModule,
      providers,
      exports: [
        RUNTIME,
        CONFIG,
        LOGGER,
        DISPATCHER,
        UNIT_OF_WORK,
        SESSION_STORE,
        CACHE,
        CACHE_KEY_REGISTRY,
        STORAGE,
        USERS,
        PAYMENT_REGISTRY,
        PAYMENT_REPOSITORY,
        PAYMENT_GATEWAY,
        TASK_REPOSITORY,
        TASK_RESPONSE_REPOSITORY,
        AGREEMENT_REPOSITORY,
        CONVERSATION_MESSAGE_REPOSITORY,
        TRACKER,
        LOCALIZATION,
        LocalizationService,
        APP_CONTEXT,
        GlobalExceptionFilter,
        PAYMENT_CACHE_INVALIDATION,
      ],
    };
  }
}
