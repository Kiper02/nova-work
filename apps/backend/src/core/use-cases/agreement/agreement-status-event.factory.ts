import type { AgreementStatus } from '@shared/constants/index.js';
import { randomUUID } from 'node:crypto';
import { StatusEventFactory } from '../../domain/Shared/events/status-event.factory.js';
import type { AgreementStatusEventRecord } from '../../ports/agreement-repository.port.types.js';

export class AgreementStatusEventFactory {
  static createAgreementStatusEvent(

    agreementId: string,
    actorId: string,
    fromStatus: AgreementStatus | null,
    toStatus: AgreementStatus,
    reason: string | null,
    occurredAt: string,
  ): AgreementStatusEventRecord {
    const event = StatusEventFactory.createStatusEvent({ fromStatus, toStatus, actorId, reason, occurredAt });
    return {
      id: randomUUID(),
      agreementId,
      ...event.toData(),
    };
  }
}
