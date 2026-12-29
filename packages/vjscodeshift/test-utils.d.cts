import j = require("./index.cjs");
interface FileInput {
  source: string;
  path?: string;
}
interface Options {
  parser?: j.Grammar;
  [k: string]: unknown;
}
type Transform = (
  file: FileInput,
  api: {
    j: j.Query;
    jscodeshift: j.Query;
    report(...args: unknown[]): void;
    stats(...args: unknown[]): void;
  },
  options: Options,
) => string | null | undefined | Promise<string | null | undefined>;
export function applyTransform(
  transform: Transform | { default: Transform; parser?: j.Grammar },
  options: Options,
  file: FileInput,
  settings?: Options,
): string | Promise<string>;
