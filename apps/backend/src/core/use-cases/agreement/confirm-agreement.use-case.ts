import { Agreement } from '../../domain/Agreement/entities/agreement.entity.js';
import { AgreementEntityService } from '../../domain/Agreement/entities/agreement.entity.service.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { AgreementQueryService } from './agreement-query.service.js';
import { AgreementTransitionService } from './agreement-transition.service.js';
import type { ConfirmAgreementCommand } from './confirm-agreement.use-case.types.js';

export type { ConfirmAgreementCommand } from './confirm-agreement.use-case.types.js';

export class ConfirmAgreementUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly agreementRepository: IAgreementRepositoryPort,
  ) {}

  async execute(command: ConfirmAgreementCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
      const agreement = new Agreement(record);
      const role = AgreementEntityService.resolveAgreementPartyRole(agreement, command.userId);
      const confirmed = AgreementEntityService.confirmAgreement(agreement, role, now);
      const saved = await this.agreementRepository.saveAgreement(context, confirmed.toRecord());
      if (agreement.status === saved.status) {
        return saved;
      }
      const statusEvent = await AgreementTransitionService.appendAgreementStatusTransition(
        context,
        this.agreementRepository,
        saved,
        agreement.status,
        command.userId,
        null,
        now,
        command.correlationId,
      );
      return { ...saved, statusEvents: [...saved.statusEvents, statusEvent] };
    });
  }
}
