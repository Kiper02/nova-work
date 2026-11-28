import type { UnitOfWorkContext } from '../../../Core/Ports/UnitOfWorkPort.js';
import type { Beneficiary } from '../../../Core/Domain/Beneficiary/Entities/Beneficiary.js';
import type { IBeneficiaryRegistryPort } from '../../../Core/Ports/BeneficiaryRegistryPort.js';
import { beneficiaryFromRow, beneficiaryToRow } from '../Mappers/BeneficiaryMapper.js';
import type { BeneficiaryOrmRow } from '../Entities/Payment/BeneficiarySchema.js';
import { stageMapWrite } from '../UnitOfWork/StagedWrite.js';

export class TypeOrmLikeBeneficiaryRepository implements IBeneficiaryRegistryPort {
  private readonly rows = new Map<string, BeneficiaryOrmRow>();

  constructor(rows: readonly BeneficiaryOrmRow[] = []) {
    for (const row of rows) {
      this.rows.set(row.id, row);
    }
  }

  async save(context: UnitOfWorkContext, beneficiary: Beneficiary): Promise<Beneficiary> {
    stageMapWrite(context, this.rows, beneficiary.id, beneficiaryToRow(beneficiary));
    return beneficiary;
  }

  async findById(id: string): Promise<Beneficiary | null> {
    const row = this.rows.get(id);
    return row === undefined ? null : beneficiaryFromRow(row);
  }

  async findByProviderExternalId(externalId: string): Promise<Beneficiary | null> {
    for (const row of this.rows.values()) {
      if (row.providerExternalId === externalId) {
        return beneficiaryFromRow(row);
      }
    }
    return null;
  }

  async listByUser(userId: string): Promise<readonly Beneficiary[]> {
    return [...this.rows.values()].filter((row) => row.userId === userId).map(beneficiaryFromRow);
  }
}
