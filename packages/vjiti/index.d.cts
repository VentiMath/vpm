declare function createJiti(
  id: string,
  options?: createJiti.JitiOptions,
): createJiti.Jiti;
declare namespace createJiti {
  interface JitiOptions {
    moduleCache?: boolean;
    fsCache?: boolean;
    jsx?: boolean;
    interopDefault?: boolean;
  }
  interface JitiResolveOptions {
    try?: boolean;
  }
  interface Jiti {
    readonly options: JitiOptions;
    resolve(id: string, options?: { try?: false }): string;
    resolve(id: string, options: JitiResolveOptions): string | undefined;
    esmResolve(id: string, options?: { try?: false }): string;
    esmResolve(id: string, options: JitiResolveOptions): string | undefined;
    import<T = unknown>(
      id: string,
      options?: { default?: boolean; try?: false },
    ): Promise<T>;
    import<T = unknown>(
      id: string,
      options: { default?: boolean; try: boolean },
    ): Promise<T | undefined>;
  }
  function createJiti(id: string, options?: JitiOptions): Jiti;
}
export = createJiti;
