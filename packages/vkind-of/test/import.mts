import kindOf from "vkind-of";
const label: kindOf.Kind = kindOf({ ignore: [/parser/] });
const fn: (input: unknown) => string = kindOf;
// @ts-expect-error The returned label is not a boolean.
const ok: boolean = kindOf(fn);
