import register = require("vbabel-register");
register({
  extensions: [".ts", ".tsx"],
  ignore: [/node_modules/],
  babelrc: false,
  configFile: false,
  plugins: [() => ({})],
});
register.revert();
// @ts-expect-error Cache must be boolean.
register({ cache: "yes" });
// @ts-expect-error Only the Babel map modes are supported.
register({ sourceMaps: "external" });
