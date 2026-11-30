import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type { Beneficiary } from '../domain/Payment/entities/beneficiary.entity.js';

export abstract class IBeneficiaryRegistryPort {
  abstract save(context: UnitOfWorkContext, beneficiary: Beneficiary): Promise<Beneficiary>;
  abstract findById(id: string): Promise<Beneficiary | null>;
  abstract findByProviderExternalId(externalId: string): Promise<Beneficiary | null>;
  abstract listByUser(userId: string): Promise<readonly Beneficiary[]>;
}
