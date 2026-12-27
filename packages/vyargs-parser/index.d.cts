declare function parse(
  input: string | readonly string[],
  options?: parse.Options,
): parse.Arguments;
declare namespace parse {
  type Names = string | readonly string[];
  type Scalar = string | number | boolean;
  interface Options {
    alias?: Record<string, Names>;
    key?: Record<string, unknown>;
    boolean?: Names;
    string?: Names;
    number?: Names;
    normalize?: Names;
    default?: Record<string, Scalar>;
    configuration?: Partial<
      Record<
        | "boolean-negation"
        | "short-option-groups"
        | "camel-case-expansion"
        | "dot-notation"
        | "parse-numbers"
        | "parse-positional-numbers"
        | "populate--"
        | "strip-dashed"
        | "strip-aliased"
        | "duplicate-arguments-array"
        | "halt-at-non-option",
        boolean
      >
    > & { "negation-prefix"?: string };
  }
  interface Arguments {
    _: (string | number)[];
    "--"?: string[];
    [key: string]: unknown;
  }
  interface Result {
    argv: Arguments;
    aliases: Record<string, string[]>;
    newAliases: Record<string, boolean>;
    defaulted: Record<string, boolean>;
    configuration: Record<string, boolean | string>;
    error: null;
  }
  function detailed(
    input: string | readonly string[],
    options?: Options,
  ): Result;
  function looksLikeNumber(value: unknown): boolean;
  function camelCase(text: string): string;
  function decamelize(text: string, separator?: string): string;
}
export = parse;
