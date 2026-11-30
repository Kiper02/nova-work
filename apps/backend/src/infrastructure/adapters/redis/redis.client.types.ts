export interface RedisClientPort {
  connect(): Promise<unknown>;
  quit(): Promise<unknown>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  expire(key: string, seconds: number): Promise<number | boolean>;
  del(...keys: string[]): Promise<number | boolean>;
  sadd(key: string, ...members: string[]): Promise<number | boolean>;
  srem(key: string, ...members: string[]): Promise<number | boolean>;
  smembers(key: string): Promise<readonly string[]>;
  mget(...keys: string[]): Promise<readonly (string | null)[]>;
}

export type RedisLikeClient = RedisClientPort;

export interface RedisClientOptions {
  readonly url?: string | undefined;
}
