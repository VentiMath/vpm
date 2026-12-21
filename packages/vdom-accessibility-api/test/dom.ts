import {
  computeAccessibleName,
  computeAccessibleDescription,
  getRole,
  isDisabled,
  isInaccessible,
  isSubtreeInaccessible,
  type IsInaccessibleOptions,
} from "vdom-accessibility-api";
declare const control: HTMLButtonElement;
const role: string | null = getRole(control);
const name: string = computeAccessibleName(control, {
  computedStyleSupportsPseudoElements: false,
  hidden: true,
});
const help: string = computeAccessibleDescription(control, {
  getComputedStyle: window.getComputedStyle,
});
const options: IsInaccessibleOptions = { isSubtreeInaccessible };
const unavailable: boolean =
  isDisabled(control) || isInaccessible(control, options);
// @ts-expect-error Text nodes are not elements.
computeAccessibleName(document.createTextNode("Help"));
// @ts-expect-error Only the two computation modes are valid.
computeAccessibleDescription(control, { compute: "value" });
