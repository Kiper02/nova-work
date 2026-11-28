import type { AppContext } from './AppContext.js';
import type { CachePort } from '../Core/Ports/CachePort.js';
import { CacheKeyRegistry } from '../Core/Domain/Shared/Services/CacheKeyRegistry.js';
import { RedisLikeCacheAdapter } from '../Infrastructure/Cache/RedisCacheAdapter.js';
import type { DomainEvent } from '../Core/Domain/Shared/Events/DomainEvent.js';
import type { IBeneficiaryRegistryPort } from '../Core/Ports/BeneficiaryRegistryPort.js';
import type { IPaymentGatewayPort } from '../Core/Ports/PaymentGatewayPort.js';
import type { IPaymentRepositoryPort } from '../Core/Ports/PaymentRepositoryPort.js';
import { PaymentCacheInvalidationSubscriber } from '../Core/Domain/PaymentDeal/Observers/PaymentCacheInvalidationSubscriber.js';
import { PaymentIdempotencyService } from '../Core/Domain/PaymentDeal/Services/PaymentIdempotencyService.js';
import { RegisterBeneficiaryUseCase } from '../Core/UseCases/Beneficiary/RegisterBeneficiaryUseCase.js';
import { ListBeneficiariesUseCase } from '../Core/UseCases/Beneficiary/ListBeneficiariesUseCase.js';
import { CreateDealUseCase } from '../Core/UseCases/PaymentDeal/CreateDealUseCase.js';
import { HoldDealUseCase } from '../Core/UseCases/PaymentDeal/HoldDealUseCase.js';
import { SplitDealUseCase } from '../Core/UseCases/PaymentDeal/SplitDealUseCase.js';
import { PayoutDealUseCase } from '../Core/UseCases/PaymentDeal/PayoutDealUseCase.js';
import { GetDealStatusUseCase } from '../Core/UseCases/PaymentDeal/GetDealStatusUseCase.js';
import { TypeOrmLikeBeneficiaryRepository } from '../Infrastructure/Persistence/Repositories/BeneficiaryRepository.js';
import { InMemoryPaymentRepository } from '../Infrastructure/Persistence/Repositories/InMemoryPaymentRepository.js';
import { MockPaymentGatewayAdapter } from '../Infrastructure/Gateways/MockPaymentGatewayAdapter.js';
import { PaymentsController } from '../Presentation/Http/Controllers/PaymentsController.js';
import {
  requireSessionResolver,
  type SessionResolver,
} from '../Presentation/Http/Guards/PaymentSessionResolver.js';
import { CreateBeneficiariesMigration } from '../Infrastructure/Persistence/Migrations/20261128120400-create-beneficiaries.js';
import { CreatePaymentDealsMigration } from '../Infrastructure/Persistence/Migrations/20261128120500-create-payment-deals.js';
import { CreateDealSplitsMigration } from '../Infrastructure/Persistence/Migrations/20261128120600-create-deal-splits.js';
import { CreatePaymentOperationsMigration } from '../Infrastructure/Persistence/Migrations/20261128120700-create-payment-operations.js';
import { BeneficiarySubscriber } from '../Infrastructure/Persistence/Subscribers/BeneficiarySubscriber.js';
import { PaymentDealSubscriber } from '../Infrastructure/Persistence/Subscribers/PaymentDealSubscriber.js';

export interface RegisterPaymentsModuleOptions {
  readonly registry?: IBeneficiaryRegistryPort;
  readonly repository?: IPaymentRepositoryPort;
  readonly gateway?: IPaymentGatewayPort;
  readonly cache?: CachePort;
  readonly sessionResolver?: SessionResolver;
}

export interface PaymentsModuleRegistration {
  readonly controller: PaymentsController;
  readonly registry: IBeneficiaryRegistryPort;
  readonly repository: IPaymentRepositoryPort;
  readonly gateway: IPaymentGatewayPort;
  readonly cache: CachePort;
  readonly cacheInvalidation: PaymentCacheInvalidationSubscriber;
  readonly migrations: readonly { readonly name: string; up(): readonly string[] }[];
  readonly subscribers: readonly [BeneficiarySubscriber, PaymentDealSubscriber];
  dispose(): void;
}

export function registerPaymentsModule(
  context: AppContext,
  options: RegisterPaymentsModuleOptions = {},
): PaymentsModuleRegistration {
  const registry = options.registry ?? new TypeOrmLikeBeneficiaryRepository();
  const repository = options.repository ?? new InMemoryPaymentRepository();
  const gateway = options.gateway ?? new MockPaymentGatewayAdapter(context.logger);
  const cacheKeyRegistry = new CacheKeyRegistry();
  const cache = options.cache ?? new RedisLikeCacheAdapter(cacheKeyRegistry);
  const cacheInvalidation = new PaymentCacheInvalidationSubscriber(cache, cacheKeyRegistry);
  const idempotency = new PaymentIdempotencyService(repository);

  const controller = new PaymentsController(
    {
      registerBeneficiary: new RegisterBeneficiaryUseCase(context.unitOfWork, registry, gateway),
      listBeneficiaries: new ListBeneficiariesUseCase(registry),
      createDeal: new CreateDealUseCase(context.unitOfWork, registry, repository),
      holdDeal: new HoldDealUseCase(context.unitOfWork, repository, gateway, idempotency),
      splitDeal: new SplitDealUseCase(
        context.unitOfWork,
        registry,
        repository,
        gateway,
        idempotency,
      ),
      payoutDeal: new PayoutDealUseCase(context.unitOfWork, repository, gateway, idempotency),
      getDealStatus: new GetDealStatusUseCase(repository),
    },
    options.sessionResolver ?? requireSessionResolver,
  );

  controller.register(context);
  const originalMatch = context.routes.match.bind(context.routes);
  context.routes.match = (method, path) =>
    originalMatch(method, path) ?? controller.matchDynamic(method, path);

  const handler = (event: DomainEvent): void => {
    cacheInvalidation.onEvent(event);
  };
  let unsubscribe = (): void => undefined;
  const subscribeCandidate: unknown = Reflect.get(context.dispatcher, 'subscribe');
  if (typeof subscribeCandidate === 'function') {
    const subscribe = subscribeCandidate as (listener: (event: DomainEvent) => void) => () => void;
    unsubscribe = subscribe.call(context.dispatcher, handler);
  }

  return {
    controller,
    registry,
    repository,
    gateway,
    cache,
    cacheInvalidation,
    migrations: [
      new CreateBeneficiariesMigration(),
      new CreatePaymentDealsMigration(),
      new CreateDealSplitsMigration(),
      new CreatePaymentOperationsMigration(),
    ],
    subscribers: [new BeneficiarySubscriber(), new PaymentDealSubscriber()],
    dispose: () => {
      unsubscribe();
      context.routes.match = originalMatch;
    },
  };
}
