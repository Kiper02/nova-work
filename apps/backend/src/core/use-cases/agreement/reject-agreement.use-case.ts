import { Agreement } from '../../domain/Agreement/entities/agreement.entity.js';
import { AgreementEntityService } from '../../domain/Agreement/entities/agreement.entity.service.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { ITaskRepositoryPort } from '../../ports/task-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { AgreementQueryService } from './agreement-query.service.js';
import { AgreementTransitionService } from './agreement-transition.service.js';
import { CloseTaskForAgreementService } from './close-task-for-agreement.service.js';
import type { RejectAgreementCommand } from './reject-agreement.use-case.types.js';

export type { RejectAgreementCommand } from './reject-agreement.use-case.types.js';

export class RejectAgreementUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly agreementRepository: IAgreementRepositoryPort,
    private readonly taskRepository: ITaskRepositoryPort,
  ) {}

  async execute(command: RejectAgreementCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
      const agreement = new Agreement(record);
      agreement.assertParty(command.userId);
      const rejected = AgreementEntityService.rejectAgreement(agreement, command.reason, now);
      const saved = await this.agreementRepository.saveAgreement(context, rejected.toRecord());
      const statusEvent = await AgreementTransitionService.appendAgreementStatusTransition(
        context,
        this.agreementRepository,
        saved,
        agreement.status,
        command.userId,
        saved.cancellationReason,
        now,
        command.correlationId,
      );
      await CloseTaskForAgreementService.closeTaskForAgreement(
        context,
        this.taskRepository,
        saved.taskId,
        command.userId,
        now,
        command.correlationId,
      );
      return { ...saved, statusEvents: [...saved.statusEvents, statusEvent] };
    });
  }
}
