import type { FirebaseApp } from "vfirebase-app-types";

/** The SDK exposes these constants on the callable storage namespace. */
export type StringFormat = "raw" | "base64" | "base64url" | "data_url";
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
  readonly size: number;
  readonly name: string;
  readonly fullPath: string;
  readonly bucket: string;
  readonly generation: string;
  readonly metageneration: string;
  readonly updated: string;
  readonly timeCreated: string;
}

export interface FirebaseStorageError extends Error {
  readonly code: string;
  status: number;
  readonly customData: { serverResponse: string | null };
  readonly serverResponse: string | null;
}

export interface UploadTaskSnapshot {
  readonly state: TaskState;
  readonly ref: Reference;
  readonly task: UploadTask;
  readonly bytesTransferred: number;
  readonly totalBytes: number;
  readonly metadata: FullMetadata;
}

type Receive<T> = (item: T) => void;
type Failure = Receive<FirebaseStorageError>;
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
      | ((reason: FirebaseStorageError) => Recovery | PromiseLike<Recovery>)
      | null,
  ): Promise<Result | Recovery>;
  catch<Recovery = never>(
    failure: (reason: FirebaseStorageError) => Recovery | PromiseLike<Recovery>,
  ): Promise<UploadTaskSnapshot | Recovery>;
}

export type ListOptions = {
  pageToken?: string | null;
  maxResults?: number | null;
};
export interface ListResult {
  items: Reference[];
  prefixes: Reference[];
  nextPageToken: string | null;
}

// Keep this import usable in compilers without the DOM standard library.
type HostBlob = typeof globalThis extends { Blob: { prototype: infer B } }
  ? B
  : never;
type Binary = HostBlob | ArrayBuffer | Uint8Array;
export interface Reference {
  readonly storage: FirebaseStorage;
  readonly bucket: string;
  readonly name: string;
  readonly fullPath: string;
  readonly root: Reference;
  readonly parent: Reference | null;
  child(segment: string): Reference;
  toString(): string;
  put(body: Binary, headers?: UploadMetadata): UploadTask;
  putString(
    body: string,
    format?: StringFormat,
    headers?: UploadMetadata,
  ): UploadTask;
  getMetadata(): Promise<FullMetadata>;
  updateMetadata(changes: SettableMetadata): Promise<FullMetadata>;
  getDownloadURL(): Promise<string>;
  delete(): Promise<void>;
  list(options?: ListOptions): Promise<ListResult>;
  listAll(): Promise<ListResult>;
}

type MockUser =
  | string
  | (({ sub: string } | { user_id: string }) & Record<string, unknown>);
export declare class FirebaseStorage {
  private constructor();
  readonly app: FirebaseApp;
  ref(path?: string): Reference;
  refFromURL(url: string): Reference;
  maxUploadRetryTime: number;
  maxOperationRetryTime: number;
  setMaxOperationRetryTime(milliseconds: number): void;
  setMaxUploadRetryTime(milliseconds: number): void;
  useEmulator(
    host: string,
    port: number,
    options?: { mockUserToken?: MockUser },
  ): void;
}

declare module "vfirebase-component" {
  interface NameServiceMapping {
    "storage-compat": FirebaseStorage;
  }
}
