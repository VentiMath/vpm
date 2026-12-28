import transform, {
  type TransformAPI,
  type TransformPlugin,
} from "vbabel-plugin-transform-nullish-coalescing-operator";
declare const api: TransformAPI;
const plugin: TransformPlugin = transform(api);
plugin.manipulateOptions({}, { plugins: [["nullishCoalescingOperator", {}]] });
// @ts-expect-error missing Babel API
transform();
