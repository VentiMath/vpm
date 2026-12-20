export type TaskState = "running" | "paused" | "success" | "canceled" | "error";
export type TaskEvent = "state_changed";

type Header =
  | "contentType"
  | "contentLanguage"
  | "contentEncoding"
  | "contentDisposition"
  | "cacheControl";
export interface SettableMetadata
  extends Partial<Record<Header, string | null>> {
  customMetadata?: Record<string, string> | null;
}
export interface UploadMetadata extends SettableMetadata {
  md5Hash?: string | null;
}
export interface FullMetadata extends UploadMetadata {
  readonly ref: StorageReference;
  readonly size: number;
  readonly name: string;
  readonly fullPath: string;
  readonly bucket: string;
  readonly generation: string;
  readonly metageneration: string;
  readonly updated: string;
  readonly timeCreated: string;
}

export class StorageError extends Error {
  readonly code: string;
  status: number;
  constructor(code: string, detail?: string, status?: number);
}

export interface UploadTaskSnapshot {
  readonly state: TaskState;
  readonly ref: StorageReference;
  readonly task: UploadTask;
  readonly bytesTransferred: number;
  readonly totalBytes: number;
  readonly metadata: FullMetadata;
}

type Receive<T> = (item: T) => void;
type Failure = Receive<StorageError>;
type Callback = () => void;
export interface StorageObserver<T> {
  next?: Receive<T> | null;
  complete?: Callback | null;
  error?: Failure | null;
}
type Subscribe = (
  listener:
    | StorageObserver<UploadTaskSnapshot>
    | Receive<UploadTaskSnapshot>
    | null,
  error?: Failure | null,
  complete?: Callback | null,
) => Callback;

/** Await the task for its final snapshot, or subscribe during the upload. */
export interface UploadTask extends PromiseLike<UploadTaskSnapshot> {
  readonly snapshot: UploadTaskSnapshot;
  on(event: TaskEvent): Subscribe;
  on(event: TaskEvent, ...handlers: Parameters<Subscribe>): Callback;
  pause(): boolean;
  resume(): boolean;
  cancel(): boolean;
  then<Result = UploadTaskSnapshot, Recovery = never>(
    success?:
      | ((value: UploadTaskSnapshot) => Result | PromiseLike<Result>)
      | null,
    failure?:
      | ((reason: StorageError) => Recovery | PromiseLike<Recovery>)
      | null,
  ): Promise<Result | Recovery>;
  catch<Recovery = never>(
    failure: (reason: StorageError) => Recovery | PromiseLike<Recovery>,
  ): Promise<UploadTaskSnapshot | Recovery>;
}

type HostBlob = typeof globalThis extends { Blob: { prototype: infer B } }
  ? B
  : never;
interface App {
  readonly name: string;
  readonly options: { storageBucket?: string; appId?: string };
}
export interface FirebaseStorage<A extends App = App> {
  readonly app: A;
  maxUploadRetryTime: number;
}
export interface StorageReference {
  readonly storage: FirebaseStorage;
  readonly bucket: string;
  readonly root: StorageReference;
  readonly parent: StorageReference | null;
  readonly fullPath: string;
  readonly name: string;
  toString(): string;
}
export function getStorage<A extends App>(
  app: A,
  bucketUrl?: string,
): FirebaseStorage<A>;
export function ref(
  storage: FirebaseStorage | StorageReference,
  path?: string,
): StorageReference;
export function connectStorageEmulator(
  storage: FirebaseStorage,
  host: string,
  port: number,
  options?: { mockUserToken?: string },
): void;
export function uploadBytesResumable(
  ref: StorageReference,
  data: HostBlob | ArrayBuffer | Uint8Array,
  metadata?: UploadMetadata,
): UploadTask;
