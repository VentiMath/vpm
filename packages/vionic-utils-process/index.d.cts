type Environment = Record<string, string | undefined>;
export declare function createProcessEnv(
  ...sources: Readonly<Environment>[]
): Environment;
export declare function getPathParts(value?: string): string[];
