import {
  FEATURES,
  createClassFeaturePlugin,
  injectInitialization,
  type CompilerPath,
  type Host,
} from "vbabel-helper-create-class-features-plugin";
declare const api: Host, root: CompilerPath;
const plugin = createClassFeaturePlugin({
  api,
  name: "fields",
  feature: FEATURES.fields,
  loose: false,
});
injectInitialization(root, null, [], (visitor) => void visitor);
// @ts-expect-error numeric feature mask required
createClassFeaturePlugin({ api, name: "fields", feature: "fields" });
