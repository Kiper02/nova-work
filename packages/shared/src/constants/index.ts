export const API_PREFIX = '/api/v1';

export const SUPPORTED_LOCALES = ['EN', 'RU'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'EN';

export const SESSION_COOKIE_NAME = 'nova_session';

export const SESSION_HEADER_NAME = 'x-session-id';

export const CSRF_HEADER_NAME = 'x-csrf-token';

export const SESSION_TTL_SECONDS = 3600;

export const CACHE_TTL_SECONDS = 60;

export const PUBLIC_BUCKET = 'nova-public';

export const PRIVATE_BUCKET = 'nova-private';

export const TASK_CATEGORIES = [
  'DEVELOPMENT',
  'DESIGN',
  'MARKETING',
  'COPYWRITING',
  'CONSULTING',
  'OTHER',
] as const;

export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_STATUSES = [
  'DRAFT',
  'OPEN',
  'IN_PROGRESS',
  'REVIEW',
  'COMPLETED',
  'IN_DEAL',
  'CLOSED',
  'CANCELLED',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_RESPONSE_STATUSES = [
  'SUBMITTED',
  'UPDATED',
  'WITHDRAWN',
  'ACCEPTED',
  'REJECTED',
] as const;

export type TaskResponseStatus = (typeof TASK_RESPONSE_STATUSES)[number];

export const AGREEMENT_STATUSES = [
  'PENDING_CONFIRMATION',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
] as const;

export type AgreementStatus = (typeof AGREEMENT_STATUSES)[number];

export const CONVERSATION_TARGET_TYPES = ['TASK', 'AGREEMENT'] as const;

export type ConversationTargetType = (typeof CONVERSATION_TARGET_TYPES)[number];

export const TASK_CURRENCY = 'RUB';

export type TaskCurrency = typeof TASK_CURRENCY;

export const TASK_TITLE_MIN_LENGTH = 3;
export const TASK_TITLE_MAX_LENGTH = 120;
export const TASK_DESCRIPTION_MIN_LENGTH = 10;
export const TASK_DESCRIPTION_MAX_LENGTH = 5000;
export const MESSAGE_MIN_LENGTH = 1;
export const MESSAGE_MAX_LENGTH = 2000;
export const TASK_RESPONSE_MESSAGE_MIN_LENGTH = MESSAGE_MIN_LENGTH;
export const TASK_RESPONSE_MESSAGE_MAX_LENGTH = MESSAGE_MAX_LENGTH;
export const AGREEMENT_RESPONSE_MESSAGE_MIN_LENGTH = MESSAGE_MIN_LENGTH;
export const AGREEMENT_RESPONSE_MESSAGE_MAX_LENGTH = MESSAGE_MAX_LENGTH;
export const CONVERSATION_MESSAGE_MIN_LENGTH = MESSAGE_MIN_LENGTH;
export const CONVERSATION_MESSAGE_MAX_LENGTH = MESSAGE_MAX_LENGTH;
export const SCOPE_MIN_LENGTH = 1;
export const SCOPE_MAX_LENGTH = 5000;
export const AGREEMENT_SCOPE_MIN_LENGTH = SCOPE_MIN_LENGTH;
export const AGREEMENT_SCOPE_MAX_LENGTH = SCOPE_MAX_LENGTH;
export const REASON_MIN_LENGTH = 1;
export const REASON_MAX_LENGTH = 500;
export const AGREEMENT_REASON_MIN_LENGTH = REASON_MIN_LENGTH;
export const AGREEMENT_REASON_MAX_LENGTH = REASON_MAX_LENGTH;
export const PERSONAL_PAGE_SIZE = 20;

export const EVENT_TYPES = {
  USER_LOCALE_CHANGED: 'user.locale.changed',
  USER_PROFILE_UPDATED: 'user.profile.updated',
  REFERENCE_UPDATED: 'reference.updated',
  PAYMENT_OPERATION_RECORDED: 'payment.operation.recorded',
} as const;
