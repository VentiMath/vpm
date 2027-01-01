import type {
  FetchRequestInfo, GaxiosOptions, GaxiosOptionsPrepared, GaxiosPromise,
  GaxiosResponse, Headers, HeadersInit
} from './common';
import type {GaxiosInterceptorManager} from './interceptor';

export declare class Gaxios {
  constructor(options?: GaxiosOptions);
  defaults: GaxiosOptions;
  protected agentCache: Map<string, {destroy(): void}>;
  interceptors: {
    request: GaxiosInterceptorManager<GaxiosOptionsPrepared>;
    response: GaxiosInterceptorManager<GaxiosResponse>;
  };
  static mergeHeaders(base?: HeadersInit, ...layers: (HeadersInit | undefined)[]): Headers;
  fetch<T = any>(input: FetchRequestInfo | GaxiosOptions, init?: GaxiosOptions): GaxiosPromise<T>;
  request<T = any>(input?: GaxiosOptions): GaxiosPromise<T>;
  protected _request<T = any>(request: GaxiosOptionsPrepared): GaxiosPromise<T>;
  destroy(): void;
}
