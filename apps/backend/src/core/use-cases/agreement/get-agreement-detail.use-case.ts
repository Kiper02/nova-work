import { Agreement } from '../../domain/Agreement/entities/agreement.entity.js';
import { StatusEventFactory } from '../../domain/Shared/events/status-event.factory.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import { AgreementQueryService } from './agreement-query.service.js';
import type { GetAgreementDetailCommand } from './get-agreement-detail.use-case.types.js';

export type { GetAgreementDetailCommand } from './get-agreement-detail.use-case.types.js';

export class GetAgreementDetailUseCase {
  constructor(private readonly agreementRepository: IAgreementRepositoryPort) {}

  async execute(command: GetAgreementDetailCommand) {
    const agreement = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
    new Agreement(agreement).assertParty(command.userId);
    const statusEvents = StatusEventFactory.sortStatusEvents(
      agreement.statusEvents.map((event) => StatusEventFactory.statusEventFromDto(event)),
    ).map((event) => StatusEventFactory.statusEventToDto(event));
    return { ...agreement, statusEvents };
  }
}
