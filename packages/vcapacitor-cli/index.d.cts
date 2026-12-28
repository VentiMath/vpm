export type Platform = "ios" | "android";
export interface SyncOptions {
  readonly cwd?: string;
}
export interface SyncResult {
  platform: Platform;
  assets: number;
}
export declare function sync(
  platform: Platform,
  options?: SyncOptions,
): Promise<SyncResult>;
