import type { FirebaseApp } from "vfirebase-app-types";
// The compatibility API permits arbitrary nested field reads on a raw
// document. A converter replaces this open shape with the caller's model.
export type DocumentData = Record<string, any>;
export type UpdateData = Record<string, unknown>;
export type FirestoreErrorCode =
  | "permission-denied"
  | "unauthenticated"
  | "not-found"
  | "already-exists"
  | "unavailable"
  | "resource-exhausted"
  | "deadline-exceeded"
  | "cancelled"
  | "aborted"
  | "out-of-range"
  | "invalid-argument"
  | "failed-precondition"
  | "unimplemented"
  | "unknown"
  | "internal"
  | "data-loss"
  | "ok";
export interface FirestoreError extends Error {
  code: FirestoreErrorCode;
}
export type LogLevel =
  | "debug"
  | "verbose"
  | "info"
  | "warn"
  | "error"
  | "silent";
export declare function setLogLevel(level: LogLevel): void;
export declare const CACHE_SIZE_UNLIMITED: number;
export interface Settings {
  ssl?: boolean;
  host?: string;
  merge?: boolean;
  ignoreUndefinedProperties?: boolean;
  cacheSizeBytes?: number;
  experimentalAutoDetectLongPolling?: boolean;
  experimentalForceLongPolling?: boolean;
}
export interface PersistenceSettings {
  synchronizeTabs?: boolean;
  experimentalForceOwningTab?: boolean;
  experimentalTabSynchronization?: boolean;
}
export interface GetOptions {
  readonly source?: "cache" | "default" | "server";
}
export interface SnapshotListenOptions {
  readonly includeMetadataChanges?: boolean;
}
export interface SnapshotOptions {
  readonly serverTimestamps?: "none" | "estimate" | "previous";
}
export interface SnapshotMetadata {
  readonly fromCache: boolean;
  readonly hasPendingWrites: boolean;
  isEqual(other: SnapshotMetadata): boolean;
}
type Field = string | FieldPath;
export type SetOptions =
  | { readonly merge?: boolean; readonly mergeFields?: never }
  | { readonly mergeFields: Field[]; readonly merge?: never };
export type OrderByDirection = "asc" | "desc";
export type WhereFilterOp =
  | "=="
  | "!="
  | "<"
  | ">"
  | "<="
  | ">="
  | "array-contains"
  | "array-contains-any"
  | "in"
  | "not-in";
export type DocumentChangeType = "modified" | "added" | "removed";

type Off = () => void;
type Next<T> = (snapshot: T) => void;
type Fail = (error: FirestoreError) => void;
type Observer<T> = { next?: Next<T>; error?: Fail; complete?: Off };
interface Stream<T> {
  onSnapshot(next: Next<T>, error?: Fail, complete?: Off): Off;
  onSnapshot(observer: Observer<T>): Off;
  onSnapshot(
    options: SnapshotListenOptions,
    next: Next<T>,
    error?: Fail,
    complete?: Off,
  ): Off;
  onSnapshot(options: SnapshotListenOptions, observer: Observer<T>): Off;
}

export interface FirestoreDataConverter<T> {
  toFirestore(model: T): DocumentData;
  toFirestore(model: Partial<T>, options: SetOptions): DocumentData;
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): T;
}

// Carry the model through both point reads and queries. Only an existing
// query row can guarantee a value without a separate presence check.
export declare class DocumentSnapshot<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> {
  protected constructor();
  readonly id: string;
  readonly ref: DocumentReference<T, Db>;
  readonly exists: boolean;
  readonly metadata: SnapshotMetadata;
  data(options?: SnapshotOptions): T | undefined;
  get(key: Field, options?: SnapshotOptions): unknown;
  isEqual(other: DocumentSnapshot<T, Db>): boolean;
}
export declare class QueryDocumentSnapshot<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> extends DocumentSnapshot<T, Db> {
  data(options?: SnapshotOptions): T;
}
export interface DocumentChange<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> {
  readonly doc: QueryDocumentSnapshot<T, Db>;
  readonly type: DocumentChangeType;
  readonly oldIndex: number;
  readonly newIndex: number;
}
export declare class QuerySnapshot<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> {
  private constructor();
  readonly query: Query<T, Db>;
  readonly docs: QueryDocumentSnapshot<T, Db>[];
  readonly size: number;
  readonly empty: boolean;
  readonly metadata: SnapshotMetadata;
  docChanges(options?: SnapshotListenOptions): DocumentChange<T, Db>[];
  forEach(
    callback: Next<QueryDocumentSnapshot<T, Db>>,
    thisArg?: unknown,
  ): void;
  isEqual(other: QuerySnapshot<T, Db>): boolean;
}

type ModelRead<T> = Stream<T> & { get(options?: GetOptions): Promise<T> };
export interface DocumentReference<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> extends ModelRead<DocumentSnapshot<T, Db>> {}
export declare class DocumentReference<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> {
  private constructor();
  readonly firestore: FirebaseFirestore;
  readonly path: string;
  readonly id: string;
  readonly parent: CollectionReference<T, Db>;
  collection(childPath: string): CollectionReference;
  set(model: T): Promise<void>;
  set(patch: Partial<T>, options: SetOptions): Promise<void>;
  update(fields: UpdateData): Promise<void>;
  update(key: Field, value: unknown, ...more: unknown[]): Promise<void>;
  delete(): Promise<void>;
  isEqual(other: DocumentReference<T, Db>): boolean;
  withConverter(converter: null): DocumentReference;
  withConverter<U>(
    converter: FirestoreDataConverter<U>,
  ): DocumentReference<U, Db>;
}

export interface Query<T = DocumentData, Db extends DocumentData = DocumentData>
  extends ModelRead<QuerySnapshot<T, Db>> {}
export declare class Query<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> {
  protected constructor();
  readonly firestore: FirebaseFirestore;
  where(key: Field, operation: WhereFilterOp, value: unknown): Query<T, Db>;
  orderBy(key: Field, direction?: OrderByDirection): Query<T, Db>;
  limit(count: number): Query<T, Db>;
  limitToLast(count: number): Query<T, Db>;
  startAt(first: unknown, ...rest: unknown[]): Query<T, Db>;
  startAfter(first: unknown, ...rest: unknown[]): Query<T, Db>;
  endAt(first: unknown, ...rest: unknown[]): Query<T, Db>;
  endBefore(first: unknown, ...rest: unknown[]): Query<T, Db>;
  isEqual(other: Query<T, Db>): boolean;
  withConverter(converter: null): Query;
  withConverter<U>(converter: FirestoreDataConverter<U>): Query<U, Db>;
}
export declare class CollectionReference<
  T = DocumentData,
  Db extends DocumentData = DocumentData,
> extends Query<T, Db> {
  private constructor();
  readonly path: string;
  readonly id: string;
  readonly parent: DocumentReference | null;
  doc(relativePath?: string): DocumentReference<T, Db>;
  add(model: T): Promise<DocumentReference<T, Db>>;
  withConverter(converter: null): CollectionReference;
  withConverter<U>(
    converter: FirestoreDataConverter<U>,
  ): CollectionReference<U, Db>;
}

// The reference determines the record type. A second argument must not
// silently widen it when a write is missing a required property.
interface Writes {
  set<T, Db extends DocumentData>(
    target: DocumentReference<T, Db>,
    record: NoInfer<T>,
  ): this;
  set<T, Db extends DocumentData>(
    target: DocumentReference<T, Db>,
    record: Partial<NoInfer<T>>,
    options: SetOptions,
  ): this;
  update<T, Db extends DocumentData>(
    target: DocumentReference<T, Db>,
    fields: UpdateData,
  ): this;
  update<T, Db extends DocumentData>(
    target: DocumentReference<T, Db>,
    key: Field,
    value: unknown,
    ...more: unknown[]
  ): this;
  delete<T, Db extends DocumentData>(target: DocumentReference<T, Db>): this;
}
export interface Transaction extends Writes {}
export declare class Transaction {
  private constructor();
  get<T, Db extends DocumentData>(
    target: DocumentReference<T, Db>,
  ): Promise<DocumentSnapshot<T, Db>>;
}
export interface WriteBatch extends Writes {}
export declare class WriteBatch {
  private constructor();
  commit(): Promise<void>;
}
export declare class FirebaseFirestore {
  private constructor();
  readonly app: FirebaseApp;
  settings(options: Settings): void;
  useEmulator(
    host: string,
    port: number,
    options?: { mockUserToken?: string | Record<string, unknown> },
  ): void;
  collection(path: string): CollectionReference;
  collectionGroup(id: string): Query;
  doc(path: string): DocumentReference;
  runTransaction<Result>(
    body: (transaction: Transaction) => Promise<Result>,
  ): Promise<Result>;
  batch(): WriteBatch;
  enableNetwork(): Promise<void>;
  disableNetwork(): Promise<void>;
  waitForPendingWrites(): Promise<void>;
  clearPersistence(): Promise<void>;
  enablePersistence(settings?: PersistenceSettings): Promise<void>;
  onSnapshotsInSync(callback: Off | Observer<void>): Off;
  terminate(): Promise<void>;
}

export declare class FieldPath {
  constructor(first: string, ...rest: string[]);
  static documentId(): FieldPath;
  isEqual(other: FieldPath): boolean;
}
export declare class FieldValue {
  private constructor();
  static serverTimestamp(): FieldValue;
  static increment(amount: number): FieldValue;
  static arrayUnion(...entries: unknown[]): FieldValue;
  static arrayRemove(...entries: unknown[]): FieldValue;
  static delete(): FieldValue;
  isEqual(other: FieldValue): boolean;
}
export declare class Timestamp {
  constructor(seconds: number, nanoseconds: number);
  readonly seconds: number;
  readonly nanoseconds: number;
  static now(): Timestamp;
  static fromMillis(milliseconds: number): Timestamp;
  static fromDate(date: Date): Timestamp;
  toDate(): Date;
  toMillis(): number;
  valueOf(): string;
  isEqual(other: Timestamp): boolean;
}
export declare class GeoPoint {
  constructor(latitude: number, longitude: number);
  readonly latitude: number;
  readonly longitude: number;
  isEqual(other: GeoPoint): boolean;
}
export declare class Blob {
  private constructor();
  static fromUint8Array(bytes: Uint8Array): Blob;
  static fromBase64String(encoded: string): Blob;
  toUint8Array(): Uint8Array;
  toBase64(): string;
  isEqual(other: Blob): boolean;
}
declare module "vfirebase-component" {
  interface NameServiceMapping {
    "firestore-compat": FirebaseFirestore;
  }
}
