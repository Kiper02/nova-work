import { Module } from '@nestjs/common';
import { PaymentIdempotencyService } from '../core/domain/Payment/services/payment-idempotency.js';
import { CreateDealUseCase } from '../core/use-cases/payment/create-deal.use-case.js';
import { GetDealStatusUseCase } from '../core/use-cases/payment/get-deal.use-case.js';
import { HoldDealUseCase } from '../core/use-cases/payment/hold-deal.use-case.js';
import { ListBeneficiariesUseCase } from '../core/use-cases/payment/list-beneficiaries.use-case.js';
import { PayoutDealUseCase } from '../core/use-cases/payment/payout-deal.use-case.js';
import { RegisterBeneficiaryUseCase } from '../core/use-cases/payment/register-beneficiary.use-case.js';
import { SplitDealUseCase } from '../core/use-cases/payment/split-deal.use-case.js';
import { PaymentsController } from '../presentation/http/controllers/payment.controller.js';
import { PAYMENT_GATEWAY, PAYMENT_REGISTRY, PAYMENT_REPOSITORY, UNIT_OF_WORK } from './tokens.js';

@Module({
  controllers: [PaymentsController],
  providers: [
    {
      provide: PaymentIdempotencyService,
      inject: [PAYMENT_REPOSITORY],
      useFactory: (repository: ConstructorParameters<typeof PaymentIdempotencyService>[0]) =>
        new PaymentIdempotencyService(repository),
    },
    {
      provide: RegisterBeneficiaryUseCase,
      inject: [UNIT_OF_WORK, PAYMENT_REGISTRY, PAYMENT_GATEWAY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof RegisterBeneficiaryUseCase>[0],
        registry: ConstructorParameters<typeof RegisterBeneficiaryUseCase>[1],
        gateway: ConstructorParameters<typeof RegisterBeneficiaryUseCase>[2],
      ) => new RegisterBeneficiaryUseCase(unitOfWork, registry, gateway),
    },
    {
      provide: ListBeneficiariesUseCase,
      inject: [PAYMENT_REGISTRY],
      useFactory: (registry: ConstructorParameters<typeof ListBeneficiariesUseCase>[0]) =>
        new ListBeneficiariesUseCase(registry),
    },
    {
      provide: CreateDealUseCase,
      inject: [UNIT_OF_WORK, PAYMENT_REGISTRY, PAYMENT_REPOSITORY],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof CreateDealUseCase>[0],
        registry: ConstructorParameters<typeof CreateDealUseCase>[1],
        repository: ConstructorParameters<typeof CreateDealUseCase>[2],
      ) => new CreateDealUseCase(unitOfWork, registry, repository),
    },
    {
      provide: HoldDealUseCase,
      inject: [UNIT_OF_WORK, PAYMENT_REPOSITORY, PAYMENT_GATEWAY, PaymentIdempotencyService],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof HoldDealUseCase>[0],
        repository: ConstructorParameters<typeof HoldDealUseCase>[1],
        gateway: ConstructorParameters<typeof HoldDealUseCase>[2],
        idempotency: ConstructorParameters<typeof HoldDealUseCase>[3],
      ) => new HoldDealUseCase(unitOfWork, repository, gateway, idempotency),
    },
    {
      provide: SplitDealUseCase,
      inject: [
        UNIT_OF_WORK,
        PAYMENT_REGISTRY,
        PAYMENT_REPOSITORY,
        PAYMENT_GATEWAY,
        PaymentIdempotencyService,
      ],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof SplitDealUseCase>[0],
        registry: ConstructorParameters<typeof SplitDealUseCase>[1],
        repository: ConstructorParameters<typeof SplitDealUseCase>[2],
        gateway: ConstructorParameters<typeof SplitDealUseCase>[3],
        idempotency: ConstructorParameters<typeof SplitDealUseCase>[4],
      ) => new SplitDealUseCase(unitOfWork, registry, repository, gateway, idempotency),
    },
    {
      provide: PayoutDealUseCase,
      inject: [UNIT_OF_WORK, PAYMENT_REPOSITORY, PAYMENT_GATEWAY, PaymentIdempotencyService],
      useFactory: (
        unitOfWork: ConstructorParameters<typeof PayoutDealUseCase>[0],
        repository: ConstructorParameters<typeof PayoutDealUseCase>[1],
        gateway: ConstructorParameters<typeof PayoutDealUseCase>[2],
        idempotency: ConstructorParameters<typeof PayoutDealUseCase>[3],
      ) => new PayoutDealUseCase(unitOfWork, repository, gateway, idempotency),
    },
    {
      provide: GetDealStatusUseCase,
      inject: [PAYMENT_REPOSITORY],
      useFactory: (repository: ConstructorParameters<typeof GetDealStatusUseCase>[0]) =>
        new GetDealStatusUseCase(repository),
    },
  ],
  exports: [
    PaymentIdempotencyService,
    RegisterBeneficiaryUseCase,
    ListBeneficiariesUseCase,
    CreateDealUseCase,
    HoldDealUseCase,
    SplitDealUseCase,
    PayoutDealUseCase,
    GetDealStatusUseCase,
  ],
})
export class PaymentsModule {}
