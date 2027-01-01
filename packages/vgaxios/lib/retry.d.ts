import type {GaxiosError, GaxiosOptions, RetryConfig} from './common';
export declare function validateRetryConfig(policy: RetryConfig): void;
export declare function getRetryConfig(error: GaxiosError, signal?: GaxiosOptions['signal']):
  Promise<{shouldRetry:boolean; config:GaxiosOptions}>;
