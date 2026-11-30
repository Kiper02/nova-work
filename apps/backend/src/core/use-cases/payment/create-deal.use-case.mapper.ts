import type { JsonValue } from '../../domain/Shared/exceptions/error-code.js';
import type { CreateDealInput } from './create-deal.use-case.types.js';

export class CreateDealUseCaseMapper {
  static dealRequestPayload(input: CreateDealInput): JsonValue {
    return {
      beneficiaryId: input.beneficiaryId,
      amountMinor: input.amountMinor,
      currency: input.currency,
      platformFeeMinor: input.platformFeeMinor,
    };
  }
}
