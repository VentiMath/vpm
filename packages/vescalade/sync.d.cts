declare function find(start: string, visit: find.Callback): string | undefined;
declare namespace find {
  type Callback = (directory: string, names: string[]) => string | false | void;
}
export = find;
