import type {CallOptions, CancellableStream, ClientOptions, GoogleAuth} from 'vgoogle-gax';

// This low-level interface describes the transport. Typed document reads and
// writes are exposed by vgoogle-cloud-firestore.
type Message = Record<string, unknown>;
type Result<T> = Promise<[T, Message | null, Message | null]>;
type Unary = (request: Message, options?: CallOptions) => Result<Message>;
type Page<T> = (request: Message, options?: CallOptions) => Result<T[]>;
type Pages<T> = (request: Message, options?: CallOptions) => AsyncIterable<T>;
type Stream = (request: Message, options?: CallOptions) => CancellableStream;
export declare class FirestoreClient {
  constructor(options?: ClientOptions);
  static readonly servicePath: string;
  static readonly apiEndpoint: string;
  static readonly scopes: string[];
  static readonly port: number;
  readonly universeDomain: string;
  readonly apiEndpoint: string;
  readonly auth: GoogleAuth;
  initialize(): Promise<unknown>;
  close(): Promise<void>;
  getProjectId(): Promise<string>;
  getDocument: Unary;
  updateDocument: Unary;
  deleteDocument: Unary;
  createDocument: Unary;
  beginTransaction: Unary;
  commit: Unary;
  rollback: Unary;
  batchWrite: Unary;
  batchGetDocuments: Stream;
  runQuery: Stream;
  executePipeline: Stream;
  runAggregationQuery: Stream;
  write(options?: CallOptions): CancellableStream;
  listen(options?: CallOptions): CancellableStream;
  listDocuments: Page<Message>;
  listDocumentsAsync: Pages<Message>;
  listDocumentsStream: Stream;
  listCollectionIds: Page<string>;
  listCollectionIdsAsync: Pages<string>;
  listCollectionIdsStream: Stream;
  partitionQuery: Page<Message>;
  partitionQueryAsync: Pages<Message>;
  partitionQueryStream: Stream;
}
export declare const v1: {FirestoreClient: typeof FirestoreClient};
export declare const protos: {google: {firestore: {v1: Record<string, unknown>}}};
