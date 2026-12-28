import plugin from "./index.cjs";
export default typeof plugin === "function" ? plugin : plugin.default;
export { environmentVisitor, skipAllButComputedKey } from "./index.cjs";
