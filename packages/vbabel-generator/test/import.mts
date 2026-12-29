import print, { generate, type GeneratorResult } from "vbabel-generator";
const result: GeneratorResult = print(
  { type: "Identifier", name: "input" },
  { sourceMaps: true },
);
const text: string = generate({ type: "NumericLiteral", value: 3 }).code;
// @ts-expect-error The caller must supply a typed syntax node.
print({ name: "input" });
