import type {
  Input,
  KyResponse,
  NormalizedOptions as CurrentNormalized,
  BeforeRetryState,
  Options as CurrentOptions,
  ResponsePromise,
  BeforeRetryHook,
} from "./index.cjs";
import { KyError } from "./index.cjs";
export { KyError };
export {
  TimeoutError,
  NetworkError,
  ResponseSizeError,
  isKyError,
  isTimeoutError,
  isNetworkError,
  isResponseSizeError,
  replaceOption,
} from "./index.cjs";
export type {
  Input,
  ResponsePromise,
  SearchParamsOption,
  RetryOptions,
} from "./index.cjs";
export interface Options extends Omit<CurrentOptions, "hooks" | "prefix"> {
  prefixUrl?: string | URL;
  hooks?: {
    beforeRequest?: ((
      request: Request,
      options: NormalizedOptions,
      state: { retryCount: number },
    ) => void | Request | Response | Promise<void | Request | Response>)[];
    beforeRetry?: ((
      state: Omit<BeforeRetryState, "options"> & { options: NormalizedOptions },
    ) => ReturnType<BeforeRetryHook>)[];
    afterResponse?: ((
      request: Request,
      options: NormalizedOptions,
      response: Response,
      state: { retryCount: number },
    ) => void | Response | Promise<void | Response>)[];
    beforeError?: ((error: HTTPError) => Error | Promise<Error>)[];
  };
}
export interface NormalizedOptions
  extends Omit<CurrentNormalized, "prefix" | "hooks"> {
  prefixUrl?: string | URL;
  hooks: Required<NonNullable<Options["hooks"]>>;
}
// The legacy entry shares the runtime constructor but uses positional hooks.
export declare class HTTPError<T = unknown> extends KyError {
  constructor(response: Response, request: Request, options: NormalizedOptions);
  response: KyResponse<T>;
  request: Request;
  options: NormalizedOptions;
  data: T | string | undefined;
}
export declare function isHTTPError<T = unknown>(
  value: unknown,
): value is HTTPError<T>;
export interface KyInstance {
  <T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  get<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  post<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  put<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  patch<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  delete<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  head<T = unknown>(input: Input, options?: Options): ResponsePromise<T>;
  create(options?: Options): KyInstance;
  extend(options?: Options | ((defaults: Options) => Options)): KyInstance;
  readonly stop: symbol;
}
declare const ky: KyInstance;
export default ky;
