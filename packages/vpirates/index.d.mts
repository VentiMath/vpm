export type Hook = (source: string, filename: string) => string;
export type Matcher = (filename: string) => boolean;
export type RevertFunction = () => void;
type Extensions = string | readonly string[];
export interface Options {
  extensions?: Extensions;
  exts?: Extensions;
  extension?: Extensions;
  ext?: Extensions;
  ignoreNodeModules?: boolean;
  matcher?: Matcher | null;
  /** A changed result is already JavaScript, even for TypeScript inputs. */
  output?: "javascript";
}
export function addHook(hook: Hook, options?: Options): RevertFunction;
declare const hooks: { addHook: typeof addHook };
export default hooks;
