declare function find(
  start: string,
  visit: find.Callback,
): Promise<string | undefined>;
declare namespace find {
  type Decision = string | false | void;
  type Callback = (
    directory: string,
    names: string[],
  ) => Decision | Promise<Decision>;
}
export = find;
