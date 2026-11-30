import type { UnitOfWorkContext } from './unit-of-work.port.types.js';
import type {
  AgreementRecord,
  AgreementStatusEventRecord,
  AgreementStatusFilter,
  ListMyAgreementsQuery,
} from './agreement-repository.port.types.js';

export abstract class IAgreementRepositoryPort {
  abstract saveAgreement(
    context: UnitOfWorkContext,
    agreement: AgreementRecord,
  ): Promise<AgreementRecord>;
  abstract findAgreementById(id: string): Promise<AgreementRecord | null>;
  abstract findAgreementByTask(taskId: string): Promise<AgreementRecord | null>;
  abstract findAgreementByResponse(responseId: string): Promise<AgreementRecord | null>;
  abstract listAgreementsByParty(
    userId: string,
    query: ListMyAgreementsQuery,
  ): Promise<readonly AgreementRecord[]>;
  abstract countAgreementsByParty(userId: string, status?: AgreementStatusFilter): Promise<number>;
  abstract saveStatusEvent(
    context: UnitOfWorkContext,
    event: AgreementStatusEventRecord,
  ): Promise<AgreementStatusEventRecord>;
  abstract listStatusEvents(agreementId: string): Promise<readonly AgreementStatusEventRecord[]>;
}
