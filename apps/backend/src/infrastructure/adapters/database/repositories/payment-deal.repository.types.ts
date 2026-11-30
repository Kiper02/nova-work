import type { UnitOfWorkContext } from '../../../../core/ports/unit-of-work.port.types.js';
import type { DealSplit } from '../../../../core/domain/Payment/entities/deal-split.entity.js';
import type { PaymentOperation } from '../../../../core/domain/Payment/entities/payment-operation.entity.js';

export interface SplitWritePort {
  saveSplit(context: UnitOfWorkContext, split: DealSplit): Promise<DealSplit>;
}

export interface OperationWritePort {
  saveOperation(context: UnitOfWorkContext, operation: PaymentOperation): Promise<PaymentOperation>;
}
