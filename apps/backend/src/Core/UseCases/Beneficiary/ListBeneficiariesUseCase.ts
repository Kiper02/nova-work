import type { Beneficiary } from '../../Domain/Beneficiary/Entities/Beneficiary.js';
import type { IBeneficiaryRegistryPort } from '../../Ports/BeneficiaryRegistryPort.js';

export class ListBeneficiariesUseCase {
  constructor(private readonly registry: IBeneficiaryRegistryPort) {}

  async execute(userId: string): Promise<readonly Beneficiary[]> {
    return this.registry.listByUser(userId);
  }
}
