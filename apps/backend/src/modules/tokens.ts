import type { AppConfig } from '../infrastructure/config/environment.schema.js';

export const CONFIG = Symbol('CONFIG');
export const APP_CONFIG = CONFIG;
export const LOGGER = Symbol('LOGGER');
export const DISPATCHER = Symbol('DISPATCHER');
export const UNIT_OF_WORK = Symbol('UNIT_OF_WORK');
export const SESSION_STORE = Symbol('SESSION_STORE');
export const CACHE = Symbol('CACHE');
export const CACHE_KEY_REGISTRY = Symbol('CACHE_KEY_REGISTRY');
export const STORAGE = Symbol('STORAGE');
export const USERS = Symbol('USERS');
export const USER_REPOSITORY = USERS;
export const TASK_REPOSITORY = Symbol('TASK_REPOSITORY');
export const TASK_RESPONSE_REPOSITORY = Symbol('TASK_RESPONSE_REPOSITORY');
export const AGREEMENT_REPOSITORY = Symbol('AGREEMENT_REPOSITORY');
export const CONVERSATION_MESSAGE_REPOSITORY = Symbol('CONVERSATION_MESSAGE_REPOSITORY');
export const PAYMENT_REGISTRY = Symbol('PAYMENT_REGISTRY');
export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');
export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
export const TRACKER = Symbol('TRACKER');
export const LOCALIZATION = Symbol('LOCALIZATION');
export const LOCALIZATION_SERVICE = LOCALIZATION;
export const APP_CONTEXT = Symbol('APP_CONTEXT');
export const RUNTIME = Symbol('RUNTIME');
export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');
export const OAUTH_PROVIDERS = Symbol('OAUTH_PROVIDERS');
export const OAUTH_STATE_STORE = Symbol('OAUTH_STATE_STORE');
export const EXTERNAL_IDENTITIES = Symbol('EXTERNAL_IDENTITIES');
export const OAUTH_USERS = Symbol('OAUTH_USERS');
export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');
export const STORED_FILE_REPOSITORY = Symbol('STORED_FILE_REPOSITORY');
export const PAYMENT_CACHE_INVALIDATION = Symbol('PAYMENT_CACHE_INVALIDATION');
export const STORED_FILE_SUBSCRIBER = Symbol('STORED_FILE_SUBSCRIBER');

export interface ConfigurationToken {
  readonly config: AppConfig;
}
