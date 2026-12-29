import entry from "./index.cjs";
export default typeof entry === "function" ? entry : entry.default;
