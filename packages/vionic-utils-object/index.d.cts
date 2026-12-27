export declare function createCaseInsensitiveObject<T = string | undefined>(): {
  [key: string]: T;
  [key: symbol]: T;
};
