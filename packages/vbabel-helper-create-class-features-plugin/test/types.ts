import api = require("vbabel-helper-create-class-features-plugin");
const file = new Map<string, number>();
const plugin = api.createClassFeaturePlugin({
  name: "test",
  api: { types: {} },
  feature: api.FEATURES.fields,
});
plugin.pre(file);
api.enableFeature(file, api.FEATURES.privateMethods, true);
api.createClassFeaturePlugin({
  name: "test",
  api: { types: {} },
  // @ts-expect-error decorators are outside the supported feature set
  feature: api.FEATURES.decorators,
});
