declare function open(
  target: string,
  options?: open.Options,
): Promise<open.LaunchedProcess>;
declare namespace open {
  interface Options {
    readonly app?: { readonly name: string };
    readonly wait?: boolean;
  }
  interface LaunchedProcess {
    readonly pid?: number;
    readonly exitCode: number | null;
    unref(): void;
    ref(): void;
    kill(signal?: string | number): boolean;
    once(event: string, listener: (...args: any[]) => void): this;
  }
}
export = open;
