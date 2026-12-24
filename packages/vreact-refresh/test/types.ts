import refresh = require("vreact-refresh/babel");
const settings: refresh.Options = { skipEnvCheck: true };
const plugin = refresh({ env: () => "development", types: {} }, settings);
// @ts-expect-error no runtime in the transform package
import runtime = require("vreact-refresh/runtime");
