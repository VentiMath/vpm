export class UID {
  constructor(value: number | bigint);
  UID: number | bigint;
}
export const maxObjectCount: number,
  maxObjectSize: number,
  maxExpandedObjectCount: number;
export interface Limits {
  maxObjectSize?: number;
  maxObjectCount?: number;
  maxExpandedObjectCount?: number;
}
export type Value =
  | null
  | boolean
  | number
  | bigint
  | string
  | Uint8Array
  | UID
  | Date
  | Value[]
  | { [key: string]: Value };
export function parseBuffer<T = Value>(
  input: Uint8Array,
  options?: Limits,
): [T];
