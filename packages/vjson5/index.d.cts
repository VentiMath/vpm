export type Reviver = (this: object, key: string, value: unknown) => unknown;
export function parse<T = unknown>(input: string, reviver?: Reviver): T;
