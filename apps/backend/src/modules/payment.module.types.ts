import type { IBeneficiaryRegistryPort } from '../core/ports/beneficiary-registry.port.js';
import type { IPaymentGatewayPort } from '../core/ports/payment-gateway.port.js';
import type { IPaymentRepositoryPort } from '../core/ports/payment-repository.port.js';

export interface InMemoryPaymentsDependencies {
  readonly registry: IBeneficiaryRegistryPort;
  readonly repository: IPaymentRepositoryPort;
  readonly gateway: IPaymentGatewayPort;
}
