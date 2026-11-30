import { BENEFICIARY_COLUMNS, BENEFICIARY_TABLE } from './beneficiary.schema.constants.js';
import type { BeneficiaryOrmRow } from './beneficiary.schema.types.js';

export type { BeneficiaryOrmRow } from './beneficiary.schema.types.js';
export { BENEFICIARY_TABLE, BENEFICIARY_COLUMNS } from './beneficiary.schema.constants.js';

export class BeneficiarySchema {
  static readonly tableName = BENEFICIARY_TABLE;
  static readonly columns = BENEFICIARY_COLUMNS;
  static readonly uniqueConstraints = ['uq_beneficiaries_provider_external_id'];
  static readonly indexes = ['idx_beneficiaries_user_id'];

  readonly row: BeneficiaryOrmRow;

  constructor(row: BeneficiaryOrmRow) {
    this.row = row;
  }
}
