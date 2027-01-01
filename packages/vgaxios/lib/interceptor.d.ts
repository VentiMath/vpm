import type {GaxiosError, GaxiosResponse, GaxiosOptions} from './common';

export interface GaxiosInterceptor<T extends GaxiosResponse | GaxiosOptions> {
  resolved?(value: T): T | PromiseLike<T>;
  rejected?(reason: GaxiosError): T | PromiseLike<T> | void;
}
export declare class GaxiosInterceptorManager<T extends GaxiosResponse | GaxiosOptions>
    extends Set<GaxiosInterceptor<T> | null> {
  apply(pending: Promise<T>): Promise<T>;
}
