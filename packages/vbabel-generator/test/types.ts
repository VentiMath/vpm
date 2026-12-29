import generator = require("vbabel-generator");
const text: string = generator.default({
  type: "Identifier",
  name: "label",
}).code;
const mapped: string | undefined = generator.generate(
  { type: "NullLiteral" },
  { sourceMaps: true },
).map?.mappings;
