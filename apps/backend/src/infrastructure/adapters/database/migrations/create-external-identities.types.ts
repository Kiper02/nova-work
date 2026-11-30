export interface MigrationLike {
  readonly name: string;
  up(): Promise<void> | void;
  down(): Promise<void> | void;
}
