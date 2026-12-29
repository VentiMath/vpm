declare function kindOf(value: unknown): kindOf.Kind;
declare namespace kindOf {
  type Kind =
    | "undefined"
    | "null"
    | "boolean"
    | "number"
    | "bigint"
    | "string"
    | "symbol"
    | "object"
    | "arguments"
    | "function"
    | "generatorfunction"
    | "generator"
    | "array"
    | "date"
    | "regexp"
    | "error"
    | "promise"
    | "map"
    | "set"
    | "weakmap"
    | "weakset"
    | "arrayiterator"
    | "stringiterator"
    | "mapiterator"
    | "setiterator"
    | "buffer"
    | "arraybuffer"
    | "sharedarraybuffer"
    | "dataview"
    | "uint8clampedarray"
    | "bigint64array"
    | "biguint64array"
    | `${"int" | "uint"}${8 | 16 | 32}array`
    | `float${16 | 32 | 64}array`;
}
export = kindOf;
