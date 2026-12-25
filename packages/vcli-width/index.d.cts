declare namespace cliWidth {
  export interface Options {
    readonly defaultWidth?: number;
    readonly output?: {
      readonly columns?: number;
      getWindowSize?(): readonly number[];
      write?(text: string): unknown;
    };
    readonly tty?: {
      getWindowSize?(): readonly number[];
      isatty?(fd: number): boolean;
    };
  }
}
declare function cliWidth(options?: cliWidth.Options): number;
export = cliWidth;
