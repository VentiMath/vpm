import plugin from "./index.cjs";
export default typeof plugin === "function" ? plugin : plugin.default;
export { defineCommonJSHook } from "./index.cjs";
