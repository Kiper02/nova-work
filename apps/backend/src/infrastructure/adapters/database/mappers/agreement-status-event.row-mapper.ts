import { StatusEvent } from '../../../../core/domain/Shared/events/status-event.js';
import type { AgreementStatusEventRecord } from '../../../../core/ports/agreement-repository.port.types.js';
import type { AgreementStatusEventOrmRow } from '../schemas/agreement-status-event.schema.types.js';

export class AgreementStatusEventRowMapper {
  static agreementStatusEventToRow(

    event: AgreementStatusEventRecord,
  ): AgreementStatusEventOrmRow {
    return {
      id: event.id,
      agreementId: event.agreementId,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      actorId: event.actorId,
      reason: event.reason,
      occurredAt: event.occurredAt,
    };
  }

  static agreementStatusEventFromRow(

    row: AgreementStatusEventOrmRow,
  ): AgreementStatusEventRecord {
    return {
      id: row.id,
      agreementId: row.agreementId,
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      actorId: row.actorId,
      reason: row.reason,
      occurredAt: row.occurredAt,
    };
  }

  static createAgreementStatusEventRecord(

    agreementId: string,
    id: string,
    event: StatusEvent,
  ): AgreementStatusEventRecord {
    return {
      id,
      agreementId,
      ...event.toData(),
    };
  }
}
