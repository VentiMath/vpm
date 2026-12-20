export const CONSTANTS: Readonly<{
  NODE_CLIENT: boolean;
  NODE_ADMIN: boolean;
  SDK_VERSION: string;
}>;
export function assert(condition: unknown, message: string): void;
export function assertionError(message: string): Error;
export interface ErrorData {
  [key: string]: unknown;
}
export class FirebaseError extends Error {
  readonly code: string;
  customData?: ErrorData;
  constructor(code: string, message: string, customData?: ErrorData);
}
export type ErrorMap<C extends string> = Readonly<Record<C, string>>;
export class ErrorFactory<
  C extends string,
  P extends Partial<Record<C, ErrorData>> = {},
> {
  constructor(service: string, label: string, messages: ErrorMap<C>);
  create<K extends C>(
    code: K,
    ...params: K extends keyof P ? [P[K]] : []
  ): FirebaseError;
}
export interface StringLike {
  toString(): string;
}
export interface Compat<T> {
  _delegate: T;
}
export function getModularInstance<T>(instance: Compat<T> | T): T;
export function contains(value: object, key: string): boolean;
export function safeGet<T extends object, K extends keyof T>(
  obj: T,
  key: K,
): T[K] | undefined;
export function isEmpty(value: object): value is {};
export function deepExtend(target: unknown, source: unknown): unknown;
export function deepCopy<T>(value: T): T;
export function deepEqual(a: unknown, b: unknown): boolean;
export function map<K extends string, V, U>(
  obj: Record<K, V>,
  fn: (value: V, key: K, obj: Record<K, V>) => U,
  context?: unknown,
): Record<K, U>;
export function querystring(
  values: Record<
    string,
    string | number | boolean | readonly (string | number)[]
  >,
): string;
export function querystringDecode(encoded: string): Record<string, string>;
export function extractQuerystring(url: string): string;
export function ordinal(n: number): string;
export function jsonEval(text: string): unknown;
export function stringify(data: unknown): string;
export function errorPrefix(name: string, arg: string): string;
export function validateArgCount(
  name: string,
  min: number,
  max: number,
  count: number,
): void;
export function validateCallback(
  name: string,
  arg: string,
  fn: Function,
  optional: boolean,
): void;
export function validateContextObject(
  name: string,
  arg: string,
  value: unknown,
  optional: boolean,
): void;
export function validateNamespace(
  name: string,
  value: string,
  optional: boolean,
): void;
export class Deferred<T> {
  promise: Promise<T>;
  resolve: (value?: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
  wrapCallback(
    callback?: (error?: unknown, value?: T) => void,
  ): (error: unknown, value?: T) => void;
}
export type NextFn<T> = (value: T) => void;
export type ErrorFn = (reason: Error) => void;
export type CompleteFn = () => void;
export type Unsubscribe = () => void;
export interface Observer<T> {
  next: NextFn<T>;
  error: ErrorFn;
  complete: CompleteFn;
}
export type PartialObserver<T> = Partial<Observer<T>>;
export type Executor<T> = (observer: Observer<T>) => void;
export interface Subscribe<T> {
  (next?: NextFn<T>, error?: ErrorFn, complete?: CompleteFn): Unsubscribe;
  (observer: PartialObserver<T>): Unsubscribe;
}
export interface Observable<T> {
  subscribe: Subscribe<T>;
}
export function createSubscribe<T>(
  start: Executor<T>,
  onEmpty?: Executor<T>,
): Subscribe<T>;
export function async(fn: Function, onError?: ErrorFn): Function;
export function promiseWithTimeout<T>(
  promise: Promise<T>,
  ms?: number,
): Promise<T>;
export const RANDOM_FACTOR: 0.5;
export const MAX_VALUE_MILLIS: number;
export function calculateBackoffMillis(
  attempt: number,
  interval?: number,
  factor?: number,
): number;

type Bytes = number[] | Uint8Array;
export const base64: {
  ENCODED_VALS_BASE: string;
  ENCODED_VALS: string;
  ENCODED_VALS_WEBSAFE: string;
  HAS_NATIVE_SUPPORT: boolean;
  encodeByteArray(bytes: Bytes, webSafe?: boolean): string;
  encodeString(text: string, webSafe?: boolean): string;
  decodeString(text: string, webSafe?: boolean): string;
  decodeStringToByteArray(text: string, webSafe?: boolean): number[];
};
export class DecodeBase64StringError extends Error {}
export function base64Encode(text: string): string;
export function base64Decode(text: string): string | null;
export function base64urlEncodeWithoutPadding(text: string): string;
export function stringToByteArray(text: string): number[];
export function stringLength(text: string): number;
export type FirebaseSignInProvider =
  | "custom"
  | "email"
  | "password"
  | "phone"
  | "anonymous"
  | "google.com"
  | "facebook.com"
  | "github.com"
  | "twitter.com"
  | "microsoft.com"
  | "apple.com";
export type EmulatorMockTokenOptions = (
  | { user_id: string }
  | { sub: string }
) & {
  uid?: never;
  iat?: number;
  exp?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  [claim: string]: unknown;
};
export function createMockUserToken(
  input: EmulatorMockTokenOptions,
  project?: string,
): string;
export function decode(token: string): {
  header: object;
  claims: Record<string, unknown>;
  data: object;
  signature: string;
};
export function isValidFormat(token: string): boolean;
export function isValidTimestamp(token: string): boolean;
export function issuedAtTime(token: string): number | null;
export function generateSHA256Hash(text: string): Promise<string>;
export class Sha1 {
  blockSize: number;
  reset(): void;
  update(bytes?: Bytes | string, length?: number): void;
  digest(): number[];
}
export interface FirebaseDefaults {
  config?: Record<string, string>;
  emulatorHosts?: Record<string, string>;
  forceEnvironment?: "node" | "browser";
  _authTokenSyncURL?: string;
  _authIdTokenMaxAge?: number;
  [key: string]: unknown;
}
export type ExperimentalKey = "authTokenSyncURL" | "authIdTokenMaxAge";
export function getDefaults(): FirebaseDefaults | undefined;
export function getDefaultAppConfig(): FirebaseDefaults["config"];
export function getDefaultEmulatorHost(service: string): string | undefined;
export function getDefaultEmulatorHostnameAndPort(
  service: string,
): [string, number] | undefined;
export function getExperimentalSetting<K extends ExperimentalKey>(
  key: K,
): FirebaseDefaults[`_${K}`];
export function getGlobal(): typeof globalThis;
export function getUA(): string;
export function isCloudWorkstation(url: string): boolean;
export function pingServer(endpoint: string): Promise<boolean>;
export function updateEmulatorBanner(name: string, running: boolean): void;
export function validateIndexedDBOpenable(): Promise<boolean>;
export function isBrowser(): boolean;
export function isBrowserExtension(): boolean;
export function isCloudflareWorker(): boolean;
export function isNode(): boolean;
export function isNodeSdk(): boolean;
export function isAdmin(): boolean;
export function isWebWorker(): boolean;
export function isMobileCordova(): boolean;
export function isReactNative(): boolean;
export function isIE(): boolean;
export function isSafari(): boolean;
export function isSafariOrWebkit(): boolean;
export function isElectron(): boolean;
export function isUWP(): boolean;
export function areCookiesEnabled(): boolean;
export function isIndexedDBAvailable(): boolean;
