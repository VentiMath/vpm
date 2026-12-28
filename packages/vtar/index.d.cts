export interface ExtractOptions {
  readonly file: string;
  readonly cwd: string;
}
export declare function extract(options: ExtractOptions): Promise<void>;
export { extract as x };
