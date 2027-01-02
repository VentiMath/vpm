/// <reference lib="es2022.array" />
/// <reference lib="es2022.string" />
/// <reference lib="es2024.promise" />
// Shared test helpers also run as Bun entry points.
interface ImportMeta {
  dir: string;
  main: boolean;
}
declare namespace Bun {
  const argv: string[];
  function sleep(delay: number | Date): Promise<void>;
  function gc(force?: boolean): void;

  // The command callers pipe bytes. Avoid pulling Node types into clients
  // that only use bun:test, but retain Buffer when the host declares it.
  type PipedBytes = typeof globalThis extends {
    Buffer: { prototype: infer B extends Uint8Array };
  } ? B : Uint8Array;
  function spawnSync(
    argv: readonly string[],
    options?: {
      cwd?: string;
      env?: Record<string, string | undefined>;
      stdin?: Uint8Array;
      stdout?: "pipe";
      stderr?: "pipe";
    },
  ): {
    stdout: PipedBytes;
    stderr: PipedBytes;
    exitCode: number | null;
    success: boolean;
  };
}

declare module "bun:test" {
  type Body = () => unknown;
  type ArgumentsOfRow<R> = R extends readonly unknown[] ? [...R] : [R];
  interface Register {
    skipIf(condition: boolean): Register;
    (title: string, body: Body, timeout?: number): void;
    each<Row extends readonly [unknown, ...unknown[]] | readonly []>(
      cases: readonly Row[],
    ): (
      title: string,
      body: (...args: ArgumentsOfRow<Row>) => unknown,
      timeout?: number,
    ) => void;
    each<Value>(
      cases: readonly Value[],
    ): (
      title: string,
      body: (value: Value) => unknown,
      timeout?: number,
    ) => void;
  }
  export const it: Register, test: Register, describe: Register;
  export function beforeAll(fn: Body): void;
  export function beforeEach(fn: Body): void;
  export function afterAll(fn: Body): void;
  export function afterEach(fn: Body): void;
  export function setSystemTime(time?: Date | number): void;

  // The fallback signatures only apply to mocks made without an implementation.
  type Callable = (...params: never[]) => unknown;
  type Unspecified = (...params: any[]) => any;
  type Outcome<R> =
    | { type: "return"; value: R }
    | { type: "throw"; value: unknown }
    | { type: "incomplete"; value: undefined };
  export interface Mock<F extends Callable = Unspecified> {
    (...args: Parameters<F>): ReturnType<F>;
    readonly mock: {
      calls: Parameters<F>[];
      results: Outcome<ReturnType<F>>[];
    };
    getMockImplementation(): F | undefined;
    mockImplementation(fn: F): this;
    mockImplementationOnce(fn: F): this;
    mockReturnValue(value: ReturnType<F>): this;
    mockReturnValueOnce(value: ReturnType<F>): this;
    mockResolvedValue(value: Awaited<ReturnType<F>>): this;
    mockResolvedValueOnce(value: Awaited<ReturnType<F>>): this;
    mockRejectedValue(reason: unknown): this;
    mockRejectedValueOnce(reason: unknown): this;
    mockReset(): this;
    mockRestore(): void;
    mockClear(): this;
  }
  export function mock<F extends Callable = Unspecified>(
    implementation?: F,
  ): Mock<F>;
  export namespace mock {
    function module(id: string, factory: Body): void | Promise<void>;
    function restore(): void;
  }
  export const jest: {
    fn: <F extends Callable = Unspecified>(implementation?: F) => Mock<F>;
  };
  export function spyOn<T extends object, K extends keyof T>(
    target: T,
    key: NonNullable<T[K]> extends Callable ? K : never,
  ): Mock<Extract<T[K], Callable>>;

  // An open interface lets the DOM matcher package register additional assertions.
  export interface Matchers<T> {
    readonly not: Matchers<T>;
    readonly resolves: AsyncMatchers<Awaited<T>>;
    readonly rejects: AsyncMatchers<unknown>;
    toBe(value: unknown): void;
    toEqual(value: unknown): void;
    toBeTruthy(): void;
    toBeFalsy(): void;
    toBeFalse(): void;
    toBeNumber(): void;
    toBeString(): void;
    toBeDefined(): void;
    toBeUndefined(): void;
    toBeNull(): void;
    toBeInstanceOf(ctor: Function): void;
    toBeCloseTo(expected: number, digits?: number): void;
    toBeGreaterThan(n: number | bigint): void;
    toBeGreaterThanOrEqual(n: number | bigint): void;
    toBeLessThan(n: number | bigint): void;
    toBeLessThanOrEqual(n: number | bigint): void;
    toContain(item: unknown): void;
    toContainEqual(item: unknown): void;
    toEndWith(text: string): void;
    toStartWith(text: string): void;
    toHaveLength(size: number): void;
    toHaveProperty(
      key: string | readonly (string | number)[],
      value?: unknown,
    ): void;
    toMatch(pattern: string | RegExp): void;
    toMatchObject(object: object): void;
    toThrow(error?: string | RegExp | Error | Function): void;
    toHaveBeenCalled(): void;
    toHaveBeenCalledTimes(count: number): void;
    toHaveBeenCalledWith(...args: unknown[]): void;
    toHaveBeenLastCalledWith(...args: unknown[]): void;
    toHaveBeenNthCalledWith(n: number, ...args: unknown[]): void;
  }
  type AsyncMatchers<T> = { readonly not: AsyncMatchers<T> } & {
    [M in Exclude<
      keyof Matchers<T>,
      "not" | "resolves" | "rejects"
    >]: Matchers<T>[M] extends (...args: infer A) => unknown
      ? (...args: A) => Promise<void>
      : never;
  };
  export function expect<T>(value: T, message?: string): Matchers<T>;
  export namespace expect {
    function any(ctor: Function): unknown;
    function anything(): unknown;
    function closeTo(value: number, digits?: number): unknown;
    function arrayContaining(value: readonly unknown[]): unknown;
    function objectContaining(value: object): unknown;
    function stringContaining(value: string): unknown;
    function stringMatching(pattern: string | RegExp): unknown;
  }
}
