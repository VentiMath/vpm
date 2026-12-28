import helpers = require("vbabel-helper-plugin-utils");
const init = helpers.declare((api, options, dir) => {
  api.assertVersion("^7.0.0");
  if (dir) api.addExternalDependency(dir);
  const val: boolean | undefined = api.assumption("pureGetters");
  return { val, opts: options };
});
const result = init({ version: "7.29.0", assertVersion() {} });
const check: boolean | undefined = result.val;
// @ts-expect-error a host API is required
init();
// @ts-expect-error invalid factory
helpers.declare(42);
