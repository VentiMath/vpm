export type EventMap = Record<string, unknown[]>;
export type Listener<Args extends unknown[]> = (...args: Args) => void;
export declare class MemoryLeakError extends Error {
  constructor(event: PropertyKey, count: number);
}
export declare class Emitter<E extends Record<keyof E, unknown[]> = EventMap> {
  static defaultMaxListeners: number;
  static listenerCount<T extends Record<keyof T, unknown[]>>(
    target: Emitter<T>,
    key: keyof T,
  ): number;
  getMaxListeners(): number;
  setMaxListeners(n: number): this;
  eventNames(): (keyof E)[];
  emit<K extends keyof E>(key: K, ...args: E[K]): boolean;
  on<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  once<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  addListener<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  prependListener<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  prependOnceListener<K extends keyof E>(
    key: K,
    listener: Listener<E[K]>,
  ): this;
  removeListener<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  off<K extends keyof E>(key: K, listener: Listener<E[K]>): this;
  listenerCount(key: keyof E): number;
  removeAllListeners(key?: keyof E): this;
  listeners<K extends keyof E>(key: K): Listener<E[K]>[];
  rawListeners<K extends keyof E>(key: K): Listener<E[K]>[];
}
