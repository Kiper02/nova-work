export interface JsonBodyOptions {
  readonly code?: 'SYSTEM.UNEXPECTED' | 'SYSTEM.VALIDATION_FAILED';
  readonly field?: string;
}
