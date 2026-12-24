import extend from "vbabel-runtime/helpers/esm/extends";
import without from "vbabel-runtime/helpers/esm/objectWithoutPropertiesLoose";
import { extends as assign } from "vbabel-runtime";
const props = extend({ value: 1 }, { label: "Date" }, undefined, {
  isOpen: true,
});
const label: string = without(props, ["value", "isOpen"]).label;
const state: boolean = assign({}, props).isOpen;
// @ts-expect-error omitted keys are not forwarded
without(props, ["label"]).label;
