import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { AxiomHttpDeliveryOptions } from './axiom.delivery.js';

export type AxiomDelivery = (events: readonly LogEvent[]) => void | Promise<void>;

export interface AxiomSubscriberOptions extends AxiomHttpDeliveryOptions {
  readonly token: string;
  readonly dataset: string;
  readonly batchSize?: number;
  readonly deliver?: AxiomDelivery;
}
