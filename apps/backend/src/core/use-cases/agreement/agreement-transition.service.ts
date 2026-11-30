import type { AgreementStatus } from '@shared/constants/index.js';
import type { StatusEventDto } from '@shared/dto/agreement.js';
import { AgreementEventsFactory } from '../../domain/Agreement/events/agreement-events.factory.js';
import type { IAgreementRepositoryPort } from '../../ports/agreement-repository.port.js';
import type { AgreementRecord } from '../../ports/agreement-repository.port.types.js';
import type { UnitOfWorkContext } from '../../ports/unit-of-work.port.types.js';
import { AgreementStatusEventFactory } from './agreement-status-event.factory.js';

export class AgreementTransitionService {
  static async appendAgreementStatusTransition(

    context: UnitOfWorkContext,
    repository: IAgreementRepositoryPort,
    agreement: AgreementRecord,
    fromStatus: AgreementStatus,
    actorId: string,
    reason: string | null,
    occurredAt: string,
    correlationId: string,
  ): Promise<StatusEventDto> {
    const statusEvent = AgreementStatusEventFactory.createAgreementStatusEvent(
      agreement.id,
      actorId,
      fromStatus,
      agreement.status,
      reason,
      occurredAt,
    );
    await repository.saveStatusEvent(context, statusEvent);
    context.addEvent(
      AgreementEventsFactory.statusChanged(
        agreement.id,
        agreement.taskId,
        fromStatus,
        agreement.status,
        actorId,
        correlationId,
      ),
    );
    return {
      fromStatus: statusEvent.fromStatus,
      toStatus: statusEvent.toStatus,
      actorId: statusEvent.actorId,
      reason: statusEvent.reason,
      occurredAt: statusEvent.occurredAt,
    };
  }
}
