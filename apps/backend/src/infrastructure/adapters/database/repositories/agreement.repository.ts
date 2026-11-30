import type { StatusEventDto } from '@shared/dto/agreement.js';
import type { IAgreementRepositoryPort } from '../../../../core/ports/agreement-repository.port.js';
import type {
  AgreementRecord,
  AgreementStatusEventRecord,
  AgreementStatusFilter,
  ListMyAgreementsQuery,
} from '../../../../core/ports/agreement-repository.port.types.js';
import type { EventDispatcherPort } from '../../../../core/ports/event-dispatcher.port.js';
import type { IUnitOfWork } from '../../../../core/ports/unit-of-work.port.js';
import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import { AgreementStatusEventRowMapper } from '../mappers/agreement-status-event.mapper.js';
import { AgreementRowMapper } from '../mappers/agreement.mapper.js';
import type { AgreementStatusEventOrmRow } from '../schemas/agreement-status-event.schema.types.js';
import type { AgreementOrmRow } from '../schemas/agreement.schema.types.js';
import { stageMapWrite } from '../unit-of-work/staged-write.js';

function paginate<T>(
  rows: readonly T[],
  query: { readonly page: number; readonly limit: number },
): readonly T[] {
  const start = (query.page - 1) * query.limit;
  return rows.slice(start, start + query.limit);
}

function statusEventKey(row: Pick<AgreementStatusEventOrmRow, 'agreementId' | 'id'>): string {
  return `${row.agreementId}:${row.id}`;
}

function toStatusEventDto(record: AgreementStatusEventRecord): StatusEventDto {
  return {
    fromStatus: record.fromStatus,
    toStatus: record.toStatus,
    actorId: record.actorId,
    reason: record.reason,
    occurredAt: record.occurredAt,
  };
}

function matchesParty(
  row: AgreementOrmRow,
  userId: string,
  status?: AgreementStatusFilter,
): boolean {
  const isParty = row.customerId === userId || row.performerId === userId;
  return isParty && (status === undefined || row.status === status);
}

export class TypeOrmLikeAgreementRepository implements IAgreementRepositoryPort {
  private readonly agreements = new Map<string, AgreementOrmRow>();
  private readonly statusEvents = new Map<string, AgreementStatusEventOrmRow>();

  constructor(
    rows: readonly AgreementOrmRow[] = [],
    statusEventRows: readonly AgreementStatusEventOrmRow[] = [],
    readonly unitOfWork?: IUnitOfWork,
    readonly dispatcher?: EventDispatcherPort,
  ) {
    for (const row of rows) {
      this.agreements.set(row.id, row);
    }
    for (const row of statusEventRows) {
      this.statusEvents.set(statusEventKey(row), row);
    }
  }

  async saveAgreement(
    context: UnitOfWorkContext,
    agreement: AgreementRecord,
  ): Promise<AgreementRecord> {
    const row = AgreementRowMapper.agreementToRow(agreement);
    stageMapWrite(context, this.agreements, row.id, row);
    return agreement;
  }

  private async withStatusEvents(row: AgreementOrmRow): Promise<AgreementRecord> {
    const events = (await this.listStatusEvents(row.id)).map(toStatusEventDto);
    return AgreementRowMapper.agreementFromRow(row, events);
  }

  async findAgreementById(id: string): Promise<AgreementRecord | null> {
    const row = this.agreements.get(id);
    return row === undefined ? null : this.withStatusEvents(row);
  }

  async findAgreementByTask(taskId: string): Promise<AgreementRecord | null> {
    for (const row of this.agreements.values()) {
      if (row.taskId === taskId) {
        return this.withStatusEvents(row);
      }
    }
    return null;
  }

  async findAgreementByResponse(responseId: string): Promise<AgreementRecord | null> {
    for (const row of this.agreements.values()) {
      if (row.responseId === responseId) {
        return this.withStatusEvents(row);
      }
    }
    return null;
  }

  async listAgreementsByParty(
    userId: string,
    query: ListMyAgreementsQuery,
  ): Promise<readonly AgreementRecord[]> {
    const rows = [...this.agreements.values()]
      .filter((row) => matchesParty(row, userId, query.status))
      .sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
      );
    const page = paginate(rows, query);
    return Promise.all(page.map((row) => this.withStatusEvents(row)));
  }

  async countAgreementsByParty(userId: string, status?: AgreementStatusFilter): Promise<number> {
    return [...this.agreements.values()].filter((row) => matchesParty(row, userId, status)).length;
  }

  async saveStatusEvent(
    context: UnitOfWorkContext,
    event: AgreementStatusEventRecord,
  ): Promise<AgreementStatusEventRecord> {
    const row = AgreementStatusEventRowMapper.agreementStatusEventToRow(event);
    stageMapWrite(context, this.statusEvents, statusEventKey(row), row);
    return event;
  }

  async listStatusEvents(agreementId: string): Promise<readonly AgreementStatusEventRecord[]> {
    return [...this.statusEvents.values()]
      .filter((row) => row.agreementId === agreementId)
      .sort(
        (left, right) =>
          left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id),
      )
      .map(AgreementStatusEventRowMapper.agreementStatusEventFromRow);
  }
}
