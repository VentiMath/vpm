import transform, {
  type TransformAPI,
  type TransformPlugin,
} from "vbabel-plugin-transform-optional-chaining";
declare const api: TransformAPI;
const plugin: TransformPlugin = transform(api);
plugin.manipulateOptions({}, { plugins: [["optionalChaining", {}]] });
// @ts-expect-error missing Babel API
transform();
