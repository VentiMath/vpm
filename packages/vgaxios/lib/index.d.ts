import type {GaxiosOptions, GaxiosPromise} from './common';
import {Gaxios} from './gaxios';

export {Gaxios};
export * from './common';
export * from './interceptor';
export declare const instance: Gaxios;
export declare function request<T = any>(options: GaxiosOptions): GaxiosPromise<T>;
