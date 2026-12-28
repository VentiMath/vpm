import plugin, {
  defineCommonJSHook,
  type TransformAPI,
  type CommonJSOptions,
} from "vbabel-plugin-transform-modules-commonjs";
declare const host: TransformAPI;
const options: CommonJSOptions = {
  lazy: (name) => !name.startsWith("."),
  allowTopLevelThis: false,
};
const name: "transform-modules-commonjs" = plugin(host, options).name;
defineCommonJSHook<string>(
  {},
  {
    name: "fixture",
    wrapReference(ref, key) {
      return key ? ref : null;
    },
  },
);
// @ts-expect-error invalid lazy list
plugin(host, { lazy: [7] });
