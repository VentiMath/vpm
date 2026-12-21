interface StyleOptions {
  getComputedStyle?: typeof window.getComputedStyle;
}
export interface ComputeTextAlternativeOptions extends StyleOptions {
  compute?: "name" | "description";
  computedStyleSupportsPseudoElements?: boolean;
  hidden?: boolean;
}
export interface IsSubtreeInaccessibleOptions extends StyleOptions {}
export interface IsInaccessibleOptions extends StyleOptions {
  isSubtreeInaccessible?: (element: Element) => boolean;
}
export declare function getRole(element: Element): string | null;
export declare function computeAccessibleName(
  element: Element,
  options?: ComputeTextAlternativeOptions,
): string;
export declare function computeAccessibleDescription(
  element: Element,
  options?: ComputeTextAlternativeOptions,
): string;
export declare function isDisabled(element: Element): boolean;
export declare function isInaccessible(
  element: Element,
  options?: IsInaccessibleOptions,
): boolean;
export declare function isSubtreeInaccessible(
  element: Element,
  options?: IsSubtreeInaccessibleOptions,
): boolean;
