import value from "./index.cjs";
export { mainSymbols, fallbackSymbols, replaceSymbols } from "./index.cjs";
// Bun already unwraps the transpiler-compatible CommonJS default.
export default value.default ?? value;
