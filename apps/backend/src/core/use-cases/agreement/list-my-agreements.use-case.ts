import { PaginatedResult } from '../../domain/Shared/value-objects/paginated-result.js';
import { PaginationParams } from '../../domain/Shared/value-objects/pagination-params.js';
import type { AgreementPartyRole } from '../../domain/Agreement/entities/agreement.entity.types.js';
import type { UserRepositoryPort } from '../../domain/User/repositories/user.repository.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import { AgreementNextActionPolicy } from './agreement-next-action.policy.js';
import type {
  ListMyAgreementsCommand,
  MyAgreementListItem,
} from './list-my-agreements.use-case.types.js';

export type {
  ListMyAgreementsCommand,
  MyAgreementListItem,
} from './list-my-agreements.use-case.types.js';

export class ListMyAgreementsUseCase {
  constructor(
    private readonly agreementRepository: IAgreementRepositoryPort,
    private readonly users?: UserRepositoryPort,
  ) {}

  async execute(command: ListMyAgreementsCommand): Promise<PaginatedResult<MyAgreementListItem>> {
    const params = new PaginationParams(command.query.page, command.query.limit);
    const query = { ...command.query, page: params.page, limit: params.limit };
    const [agreements, total] = await Promise.all([
      this.agreementRepository.listAgreementsByParty(command.userId, query),
      this.agreementRepository.countAgreementsByParty(command.userId, query.status),
    ]);
    const partyAgreements = agreements.filter(
      (agreement) =>
        (agreement.customerId === command.userId || agreement.performerId === command.userId) &&
        (query.status === undefined || agreement.status === query.status),
    );
    const data = await Promise.all(
      partyAgreements.map(async (agreement) => {
        const role: AgreementPartyRole =
          agreement.customerId === command.userId ? 'CUSTOMER' : 'PERFORMER';
        const counterpartyId = role === 'CUSTOMER' ? agreement.performerId : agreement.customerId;
        const counterparty = await this.users?.findById(counterpartyId);
        return {
          ...agreement,
          counterpartyId,
          counterpartyDisplayName: counterparty?.email ?? null,
          nextAction: AgreementNextActionPolicy.resolveAgreementNextAction(agreement, role),
        };
      }),
    );
    return new PaginatedResult(data, total, params);
  }
}
