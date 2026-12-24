declare namespace PropTypes {
  interface Validator<T> {
    (
      props: Record<string, unknown>,
      name: string,
      component: string,
      location: string,
      path: string | null,
      ...extra: unknown[]
    ): Error | null;
    readonly __type?: T;
  }
  interface Requireable<T> extends Validator<T | null | undefined> {
    isRequired: Validator<NonNullable<T>>;
  }
  type ValidationMap<T> = { [P in keyof T]?: Validator<T[P]> };
  type InferType<V> = V extends Validator<infer T> ? T : never;
  type Optional<S> = {
    [K in keyof S]-?: S[K] extends Requireable<any> ? K : never;
  }[keyof S];
  type InferProps<S> = {
    [K in Exclude<keyof S, Optional<S>>]: InferType<S[K]>;
  } & { [K in Optional<S>]?: InferType<S[K]> };
  const any: Requireable<any>,
    array: Requireable<unknown[]>,
    bigint: Requireable<bigint>,
    bool: Requireable<boolean>,
    func: Requireable<Function>,
    node: Requireable<unknown>,
    number: Requireable<number>,
    object: Requireable<object>,
    string: Requireable<string>,
    symbol: Requireable<symbol>,
    element: Requireable<object>,
    elementType: Requireable<string | symbol | object>;
  function arrayOf<T>(rule: Validator<T>): Requireable<T[]>;
  function objectOf<T>(rule: Validator<T>): Requireable<Record<string, T>>;
  function instanceOf<T>(
    constructor: abstract new (...args: any[]) => T,
  ): Requireable<T>;
  function oneOf<const T>(values: readonly T[]): Requireable<T>;
  function oneOfType<T extends readonly Validator<any>[]>(
    validators: T,
  ): Requireable<NonNullable<InferType<T[number]>>>;
  function shape<S extends Record<string, Validator<any>>>(
    schema: S,
  ): Requireable<InferProps<S>>;
  const exact: typeof shape;
  function checkPropTypes(
    schema: Record<string, Validator<any>>,
    values: object,
    location: string,
    component: string,
    getStack?: () => string,
  ): void;
  namespace checkPropTypes {
    function resetWarningCache(): void;
  }
  function resetWarningCache(): void;
}
export = PropTypes;
