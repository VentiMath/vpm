import measure = require("vfast-string-truncated-width");
declare namespace columns {
  type Options = measure.WidthOptions;
}
declare function columns(input: string, options?: columns.Options): number;
export = columns;
