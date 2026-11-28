import { randomUUID } from 'node:crypto';
import type { IUnitOfWork } from '../../Ports/UnitOfWorkPort.js';
import { createBeneficiarySchema } from '@shared/schemas/payments.js';
import type { BeneficiarySubjectType } from '../../Domain/PaymentDeal/Enums/PaymentStatus.js';
import { beneficiaryRegisteredEvent } from '../../Domain/PaymentDeal/Events/PaymentEvents.js';
import { PaymentApplicationError } from '../../Domain/PaymentDeal/Exceptions/PaymentError.js';
import {
  createBeneficiary,
  type Beneficiary,
  type BeneficiaryRequisites,
} from '../../Domain/Beneficiary/Entities/Beneficiary.js';
import type { IBeneficiaryRegistryPort } from '../../Ports/BeneficiaryRegistryPort.js';
import type { IPaymentGatewayPort } from '../../Ports/PaymentGatewayPort.js';

export interface RegisterBeneficiaryInput {
  readonly userId: string;
  readonly subjectType: BeneficiarySubjectType;
  readonly requisites: BeneficiaryRequisites;
  readonly providerExternalId?: string;
  readonly correlationId: string;
}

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

    const draft = createBeneficiary({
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
    const beneficiary: Beneficiary = {
      ...draft,
      providerExternalId: providerRef.providerExternalId,
    };

    return this.unitOfWork.run(async (context) => {
      await this.registry.save(context, beneficiary);
      context.addEvent(
        beneficiaryRegisteredEvent(beneficiary.id, beneficiary.userId, input.correlationId),
      );
      return beneficiary;
    });
  }
}
