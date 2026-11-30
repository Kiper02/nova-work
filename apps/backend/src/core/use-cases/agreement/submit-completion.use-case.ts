import { Agreement } from '../../domain/Agreement/entities/agreement.entity.js';
import { AgreementEntityService } from '../../domain/Agreement/entities/agreement.entity.service.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { IUnitOfWork } from '../../ports/unit-of-work.port.js';
import { AgreementQueryService } from './agreement-query.service.js';
import type { SubmitCompletionCommand } from './submit-completion.use-case.types.js';

export type { SubmitCompletionCommand } from './submit-completion.use-case.types.js';

export class SubmitCompletionUseCase {
  constructor(
    private readonly unitOfWork: IUnitOfWork,
    private readonly agreementRepository: IAgreementRepositoryPort,
  ) {}

  async execute(command: SubmitCompletionCommand) {
    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    return this.unitOfWork.run(async (context) => {
      const record = await AgreementQueryService.getAgreementOrThrow(this.agreementRepository, command.agreementId);
      const agreement = new Agreement(record);
      agreement.assertPerformer(command.userId);
      const submitted = AgreementEntityService.submitAgreementCompletion(agreement, now);
      return this.agreementRepository.saveAgreement(context, submitted.toRecord());
    });
  }
}
