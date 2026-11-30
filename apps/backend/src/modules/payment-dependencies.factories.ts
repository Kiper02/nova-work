import type { LoggerPort } from '../core/ports/logger-port.port.js';
import { MockPaymentGatewayAdapter } from '../infrastructure/adapters/payment/payment-gateway.adapter.js';
import { InMemoryPaymentRepository } from '../infrastructure/adapters/database/repositories/in-memory-payment.repository.js';
import { TypeOrmLikeBeneficiaryRepository } from '../infrastructure/adapters/database/repositories/beneficiary.repository.js';
import type { InMemoryPaymentsDependencies } from './payment.module.types.js';

export function createInMemoryPaymentsDependencies(
  logger: LoggerPort,
): InMemoryPaymentsDependencies {
  return {
    registry: new TypeOrmLikeBeneficiaryRepository(),
    repository: new InMemoryPaymentRepository(),
    gateway: new MockPaymentGatewayAdapter(logger),
  };
}
