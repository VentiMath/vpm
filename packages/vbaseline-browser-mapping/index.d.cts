export interface BrowserVersion {
  browser: string;
  version: string;
  release_date: string;
  engine?: string;
  engine_version?: string;
}
export type Options = {
  includeDownstreamBrowsers?: boolean;
  includeKaiOS?: boolean;
  suppressWarnings?: boolean;
  listAllCompatibleVersions?: false;
} & (
  | { targetYear: number | string; widelyAvailableOnDate?: never }
  | { targetYear?: never; widelyAvailableOnDate?: string | number }
);
export declare function getCompatibleVersions(
  options?: Options,
): BrowserVersion[];
