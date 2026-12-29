declare function browserslist(
  query?: browserslist.Input | null,
  options?: browserslist.Options,
): string[];
declare namespace browserslist {
  type Input = string | readonly string[];
  interface Options {
    path?: string | false;
    config?: string;
    env?: string;
    mobileToDesktop?: boolean;
    ignoreUnknownVersions?: boolean;
    throwOnMissing?: boolean;
  }
  type Config = Record<string, Input | undefined>;
  interface Browser {
    name: string;
    versions: string[];
    released: string[];
    releaseDate: Record<string, number | null>;
  }
  const aliases: Record<string, string | undefined>,
    desktopNames: Record<string, string | undefined>,
    versionAliases: Record<string, Record<string, string | undefined>>,
    data: Record<string, Browser>,
    usage: { global: Record<string, number> },
    defaults: string[],
    nodeVersions: string[];
  function resolve(
    query?: Input | null,
    options?: Options,
  ): { browsers: string[]; configFile: string | undefined };
  function loadConfig(options?: Options): Input | undefined;
  function readConfig(file: string): Config;
  function findConfigFile(start?: string | false): string | undefined;
  function findConfig(start?: string | false): Config | undefined;
  function parseConfig(text: string): Config;
  function clearCaches(): void;
  function coverage(browsers: readonly string[]): number;
}
export = browserslist;
