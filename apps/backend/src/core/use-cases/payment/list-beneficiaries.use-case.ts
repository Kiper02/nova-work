import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import type { Beneficiary } from '../../domain/Payment/entities/beneficiary.entity.js';
import type { IBeneficiaryRegistryPort } from '../../ports/beneficiary-registry.port.js';
import { BeneficiaryService } from '../../domain/Payment/services/beneficiary.service.js';
import type { ListBeneficiariesCommand } from './list-beneficiaries.use-case.types.js';

export type { ListBeneficiariesCommand } from './list-beneficiaries.use-case.types.js';

export class ListBeneficiariesUseCase {
  constructor(private readonly registry: IBeneficiaryRegistryPort) {}

  async execute(command: ListBeneficiariesCommand): Promise<PaginatedResult<Beneficiary>> {
    const service = new BeneficiaryService();
    const owned = (await this.registry.listByUser(command.userId)).filter((beneficiary) =>
      service.belongsTo(beneficiary, command.userId),
    );
    return new PaginatedResult(
      owned.slice(command.pagination.skip, command.pagination.skip + command.pagination.take),
      owned.length,
      command.pagination,
    );
  }
}
