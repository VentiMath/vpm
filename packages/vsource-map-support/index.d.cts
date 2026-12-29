import type { RawMap } from "vsource-map";
export interface SourcePosition {
  source: string;
  line: number;
  column: number;
  name?: string | null;
}
export interface RetrievedMap {
  url: string | null;
  map: RawMap | string;
}
export interface Options {
  environment?: "auto" | "node";
  handleUncaughtExceptions?: false;
  hookRequire?: false;
  retrieveSourceMap?: (filename: string) => RetrievedMap | null | undefined;
  retrieveFile?: (filename: string) => string | null | undefined;
  overrideRetrieveSourceMap?: boolean;
  overrideRetrieveFile?: boolean;
}
export interface Frame {
  getFileName(): string | null | undefined;
  getLineNumber(): number | null;
  getColumnNumber(): number | null;
}
export function install(options?: Options): void;
export function uninstall(): void;
export function resetRetrieveHandlers(): void;
export function retrieveSourceMap(source: string): RetrievedMap | null;
export function mapSourcePosition(position: SourcePosition): SourcePosition;
export function wrapCallSite<T extends Frame>(frame: T): T;
export function getErrorSource(error: { stack?: string }): string | null;
