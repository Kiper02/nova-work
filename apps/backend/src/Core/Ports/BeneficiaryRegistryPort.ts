import type { UnitOfWorkContext } from './UnitOfWorkPort.js';
import type { Beneficiary } from '../Domain/Beneficiary/Entities/Beneficiary.js';

export interface IBeneficiaryRegistryPort {
  save(context: UnitOfWorkContext, beneficiary: Beneficiary): Promise<Beneficiary>;
  findById(id: string): Promise<Beneficiary | null>;
  findByProviderExternalId(externalId: string): Promise<Beneficiary | null>;
  listByUser(userId: string): Promise<readonly Beneficiary[]>;
}
