export interface PluginAPI {
  readonly version: string;
  assertVersion(range: number | string): void;
  assumption(name: string): boolean | undefined;
  targets(): Record<string, string>;
  addExternalDependency(file: string): void;
}
export type Host<Extra extends object> = Extra &
  Pick<PluginAPI, "version"> &
  Partial<PluginAPI>;
export declare function declare<
  Result,
  Options extends object = Record<string, unknown>,
  Extra extends object = object,
>(
  factory: (
    api: PluginAPI & Extra,
    options: Options,
    directory: string | undefined,
  ) => Result,
): (api: Host<Extra>, options?: Options | null, directory?: string) => Result;
export { declare as declarePreset };
