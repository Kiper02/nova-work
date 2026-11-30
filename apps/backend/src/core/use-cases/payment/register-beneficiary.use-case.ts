import { randomUUID } from 'node:crypto';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { createBeneficiarySchema } from '@shared/schemas/payments.js';
import { beneficiaryRegisteredEvent } from '../../domain/Payment/events/payment-events.js';
import { PaymentApplicationError } from '../../domain/Payment/exceptions/payment-application.error.js';
import { BeneficiaryEntityService } from '../../domain/Payment/entities/beneficiary.entity.service.js';
import type { Beneficiary } from '../../domain/Payment/entities/beneficiary.entity.js';
import type { IBeneficiaryRegistryPort } from '../../ports/beneficiary-registry.port.js';
import type { IPaymentGatewayPort } from '../../ports/payment-gateway.port.js';
import type { RegisterBeneficiaryInput } from './register-beneficiary.use-case.types.js';

export type { RegisterBeneficiaryInput } from './register-beneficiary.use-case.types.js';

export class RegisterBeneficiaryUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly registry: IBeneficiaryRegistryPort,
    private readonly gateway: IPaymentGatewayPort,
  ) {}

  async execute(input: RegisterBeneficiaryInput): Promise<Beneficiary> {
    const candidate = {
      subjectType: input.subjectType,
      requisites: input.requisites,
      ...(input.providerExternalId === undefined
        ? {}
        : { providerExternalId: input.providerExternalId }),
    };
    const parsed = createBeneficiarySchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new PaymentApplicationError('PAYMENTS.INVALID_REQUISITES', {
        field: issue === undefined ? 'requisites' : String(issue.path[0] ?? 'requisites'),
      });
    }

    if (input.providerExternalId !== undefined) {
      const duplicate = await this.registry.findByProviderExternalId(input.providerExternalId);
      if (duplicate !== null) {
        throw new PaymentApplicationError('PAYMENTS.DUPLICATE_EXTERNAL_ID', {
          field: 'providerExternalId',
        });
      }
    }

    const draft = BeneficiaryEntityService.createBeneficiary({
      id: randomUUID(),
      userId: input.userId,
      subjectType: input.subjectType,
      requisites: input.requisites,
      providerExternalId: input.providerExternalId ?? null,
    });
    const providerRef =
      input.providerExternalId === undefined
        ? await this.gateway.registerBeneficiary(draft, input.correlationId)
        : { providerExternalId: input.providerExternalId };
    const beneficiary: Beneficiary = draft.withProviderExternalId(providerRef.providerExternalId);

    return this.unitOfWork.run(async (context) => {
      await this.registry.save(context, beneficiary);
      context.addEvent(
        beneficiaryRegisteredEvent(beneficiary.id, beneficiary.userId, input.correlationId),
      );
      return beneficiary;
    });
  }
}
