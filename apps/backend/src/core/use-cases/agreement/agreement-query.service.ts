import { ApplicationError } from '../../domain/Shared/exceptions/application-error.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { AgreementRecord } from '../../ports/agreement-repository.port.types.js';

export class AgreementQueryService {
  static async getAgreementOrThrow(

    repository: IAgreementRepositoryPort,
    agreementId: string,
  ): Promise<AgreementRecord> {
    const agreement = await repository.findAgreementById(agreementId);
    if (agreement === null) {
      throw new ApplicationError('AGREEMENTS.NOT_FOUND', { field: 'agreementId' });
    }
    return agreement;
  }
}
