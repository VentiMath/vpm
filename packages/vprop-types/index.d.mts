import type Types from "./index.cjs";
declare const PropTypes: typeof Types;
export { PropTypes };
export default PropTypes;
export const {
  any,
  array,
  bigint,
  bool,
  func,
  node,
  number,
  object,
  string,
  symbol,
  element,
  elementType,
  oneOf,
  oneOfType,
  arrayOf,
  objectOf,
  instanceOf,
  shape,
  exact,
  checkPropTypes,
  resetWarningCache,
}: typeof Types;
export type Validator<T> = Types.Validator<T>;
export type Requireable<T> = Types.Requireable<T>;
export type ValidationMap<T> = Types.ValidationMap<T>;
export type InferType<V> = Types.InferType<V>;
export type InferProps<S> = Types.InferProps<S>;
