import react = require("vvitejs-plugin-react");
const list: react.Plugin[] = react({ jsxRuntime: "classic" });
// @ts-expect-error unsupported legacy option
react({ babel: { plugins: [] } });
// @ts-expect-error unknown JSX mode
react({ jsxRuntime: "runtime" });
