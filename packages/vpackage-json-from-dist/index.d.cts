/** A filename or native file URL. */
export type Source = string | {readonly href:string; readonly protocol:string};
export function findPackageJson(from:Source, pathFromSrc?:string): string;
/** Reads fresh JSON; the generic is a caller assertion, not schema validation. */
export function loadPackageJson<T = any>(from:Source, pathFromSrc?:string): T;
