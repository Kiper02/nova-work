import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { LogSubscriber } from '../../../core/ports/log-subscriber.port.js';
import { createAxiomHttpDelivery } from './axiom.delivery.js';
import type { AxiomDelivery, AxiomSubscriberOptions } from './axiom.subscriber.types.js';

export class AxiomSubscriber implements LogSubscriber {
  readonly name = 'axiom';
  readonly token: string;
  readonly dataset: string;

  private readonly batchSize: number;
  private readonly deliver: AxiomDelivery;
  private readonly buffer: LogEvent[] = [];

  constructor(options: AxiomSubscriberOptions) {
    if (options.token.trim().length === 0) {
      throw new Error('Axiom token must not be empty');
    }
    if (options.dataset.trim().length === 0) {
      throw new Error('Axiom dataset must not be empty');
    }
    this.token = options.token;
    this.dataset = options.dataset;
    this.batchSize = Math.max(1, options.batchSize ?? 50);
    this.deliver =
      options.deliver ??
      createAxiomHttpDelivery({
        token: options.token,
        dataset: options.dataset,
        url: options.url,
        fetchImpl: options.fetchImpl,
      });
  }

  onLog(event: LogEvent): void {
    this.buffer.push(event);
    if (this.buffer.length >= this.batchSize) {
      void this.flush();
    }
  }

  async flush(): Promise<readonly LogEvent[]> {
    if (this.buffer.length === 0) {
      return [];
    }
    const batch = [...this.buffer];
    this.buffer.length = 0;
    await this.deliver(batch);
    return batch;
  }

  pendingCount(): number {
    return this.buffer.length;
  }
}
