import type { LogEvent } from '../../../core/domain/Shared/events/log-event.js';
import type { AxiomDelivery } from './axiom.subscriber.types.js';

export interface AxiomHttpDeliveryOptions {
  readonly token?: string | undefined;
  readonly dataset?: string | undefined;
  readonly url?: string | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
}

export interface AxiomConfigLike {
  readonly AXIOM_TOKEN: string;
  readonly AXIOM_DATASET: string;
}

const PLACEHOLDER_PATTERN =
  /^(replace[-_ ]?with|placeholder|change[-_ ]?me|your[-_ ]|example|sample|dummy|test|xxx+|none|local[-_ ]?only)/i;

export function isPlaceholderAxiomValue(value: string): boolean {
  const normalized = value.trim();
  return normalized.length === 0 || PLACEHOLDER_PATTERN.test(normalized);
}

export function isRealAxiomConfig(token: string, dataset: string): boolean {
  return !isPlaceholderAxiomValue(token) && !isPlaceholderAxiomValue(dataset);
}

function resolve(options: AxiomHttpDeliveryOptions): {
  readonly token: string;
  readonly dataset: string;
  readonly url: string;
  readonly fetchImpl: typeof fetch | undefined;
} {
  const token = options.token ?? process.env.AXIOM_TOKEN ?? '';
  const dataset = options.dataset ?? process.env.AXIOM_DATASET ?? '';
  const url =
    options.url ?? `https://api.axiom.co/v1/datasets/${encodeURIComponent(dataset)}/ingest`;
  return { token, dataset, url, fetchImpl: options.fetchImpl ?? globalThis.fetch };
}

export function createAxiomHttpDelivery(options?: AxiomHttpDeliveryOptions): AxiomDelivery;
export function createAxiomHttpDelivery(token: string, dataset: string): AxiomDelivery;
export function createAxiomHttpDelivery(
  first: AxiomHttpDeliveryOptions | string = {},
  second?: string,
): AxiomDelivery {
  const options: AxiomHttpDeliveryOptions =
    typeof first === 'string' ? { token: first, dataset: second ?? '' } : first;
  const resolved = resolve(options);
  if (!isRealAxiomConfig(resolved.token, resolved.dataset)) {
    return () => undefined;
  }
  const fetchImpl = resolved.fetchImpl;
  if (typeof fetchImpl !== 'function') {
    return () => undefined;
  }
  return async (events: readonly LogEvent[]) => {
    try {
      await fetchImpl(resolved.url, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${resolved.token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify([...events]),
      });
    } catch {
      return;
    }
  };
}

export function createAxiomDeliveryFromConfig(config: AxiomConfigLike): AxiomDelivery {
  return createAxiomHttpDelivery({ token: config.AXIOM_TOKEN, dataset: config.AXIOM_DATASET });
}

export const createAxiomDelivery = createAxiomHttpDelivery;
