export {
  Status,
  GoogleError,
  RetryOptions,
  createRetryOptions,
  createBackoffSettings,
  createDefaultBackoffSettings,
  CallSettings,
  constructSettings,
} from "./application";
export type {
  BackoffSettings,
  CallOptions,
  ClientConfig,
  ServiceConfig,
} from "./application";
export declare function httpCode(code: number): number;
export declare function camel(name: string): string;
