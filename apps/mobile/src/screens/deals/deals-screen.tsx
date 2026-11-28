import type { DealEntityView } from '../../entities/deal/api/deal-api.js';

export interface DealsScreenModel {
  readonly title: string;
  readonly deals: readonly DealEntityView[];
  readonly loading: boolean;
  readonly error: string | null;
}

export function createInitialDealsScreenModel(): DealsScreenModel {
  return {
    title: 'Deals',
    deals: [],
    loading: false,
    error: null,
  };
}

export function renderDealsScreen(model: DealsScreenModel): string {
  const lines = [model.title];
  if (model.loading) {
    lines.push('Loading...');
    return lines.join('\n');
  }
  if (model.error !== null) {
    lines.push(`Error: ${model.error}`);
  }
  for (const deal of model.deals) {
    lines.push(`${deal.id} ${deal.status} ${deal.amountMinor} ${deal.currency}`);
  }
  return lines.join('\n');
}
