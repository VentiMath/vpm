declare function exists(path: string): Promise<boolean>;
declare namespace exists {
  function sync(path: string): boolean;
}
export = exists;
