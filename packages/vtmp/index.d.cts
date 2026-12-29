export interface Options {
  tmpdir?: string;
  prefix?: string;
  postfix?: string;
  name?: string;
  mode?: number;
  tries?: number;
  keep?: boolean;
  detachDescriptor?: boolean;
  discardDescriptor?: boolean;
}
export type Remove = (done?: (err?: Error) => void) => void;
export type FileCallback<D = number> = (
  error: Error | null,
  name: string,
  fd: D,
  removeCallback: Remove,
) => void;
export interface FileResult<D = number> {
  name: string;
  fd: D;
  removeCallback: () => void;
}
type Descriptor<O extends Options> = "discardDescriptor" extends keyof O
  ? O extends { discardDescriptor: true }
    ? undefined
    : true extends O["discardDescriptor"]
      ? number | undefined
      : number
  : number;
export const tmpdir: string;
export function setGracefulCleanup(): void;
export function file(callback: FileCallback): void;
export function file<const O extends Options>(
  options: O,
  callback: FileCallback<Descriptor<O>>,
): void;
export function fileSync(): FileResult;
export function fileSync<const O extends Options>(
  options: O,
): FileResult<Descriptor<O>>;
