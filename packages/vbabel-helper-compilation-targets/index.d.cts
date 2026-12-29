export type Target =
  | "node"
  | "deno"
  | "chrome"
  | "opera"
  | "edge"
  | "firefox"
  | "safari"
  | "ie"
  | "ios"
  | "android"
  | "electron"
  | "samsung"
  | "rhino"
  | "opera_mobile";
export type Targets = Partial<Record<Target, string>>;
type Query = string | readonly string[];
export type InputTargets = Partial<
  Record<Exclude<Target, "node">, string | number>
> & {
  node?: string | number | true;
  browsers?: Query;
  esmodules?: boolean | "intersect";
};
export interface Options {
  configPath?: string;
  configFile?: string;
  browserslistEnv?: string;
  ignoreBrowserslistConfig?: boolean;
  onBrowserslistConfigFound?: (file: string) => void;
}
export type Support = Readonly<Record<string, Targets>>;
export const TargetNames: { readonly [K in Target]: K };
export const unreleasedLabels: { readonly safari: "tp" };
export default function getTargets(
  input?: InputTargets,
  options?: Options,
): Targets;
export function isBrowsersQueryValid(input: unknown): input is Query;
export function prettifyTargets(targets: Targets): Targets;
export function getInclusionReasons(
  item: string,
  targets: Targets,
  list: Support,
): Targets;
export function isRequired(
  item: string,
  targets: Targets,
  options?: {
    includes?: ReadonlySet<string>;
    excludes?: ReadonlySet<string>;
    compatData?: Support;
  },
): boolean;
export function filterItems(
  list: Support,
  includes: ReadonlySet<string>,
  excludes: ReadonlySet<string>,
  targets: Targets,
  defaultIncludes: readonly string[] | null,
  defaultExcludes?: readonly string[] | null,
  pluginSyntaxMap?: ReadonlyMap<string, string | null>,
): Set<string>;
