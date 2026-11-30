import type { ListMyAgreementsQueryDto, AgreementDto } from '@shared/dto/agreement.js';

export interface ListMyAgreementsCommand {
  readonly userId: string;
  readonly query: ListMyAgreementsQueryDto;
}

export type AgreementNextAction =
  | 'CONFIRM_TERMS'
  | 'WAIT_FOR_COUNTERPARTY'
  | 'SUBMIT_COMPLETION'
  | 'WAIT_FOR_COMPLETION'
  | 'ACCEPT_COMPLETION'
  | 'NONE';

export type MyAgreementListItem = AgreementDto & {
  readonly counterpartyId: string;
  readonly counterpartyDisplayName: string | null;
  readonly nextAction: AgreementNextAction;
};
