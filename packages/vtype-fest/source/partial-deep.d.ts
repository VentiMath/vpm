/** Array policy for nested patches. */
export type PartialDeepOptions = {
  /** Descend into lists and tuples. By default a patch replaces the whole list. */
  recurseIntoArrays?: boolean;
  /** In recursive mode, allow an undefined list entry. Defaults to true. */
  allowUndefinedInNonTupleArrays?: boolean;
};

type Leaf = string | number | bigint | boolean | symbol | Date | RegExp | Function;

// Homomorphic mapping retains readonly keys, tuple labels and rest positions.
type Fields<T, Options extends PartialDeepOptions> = {
  [K in keyof T]?: PartialDeep<T[K], Options>;
};

type Sequence<T extends readonly unknown[], Options extends PartialDeepOptions> =
  Options['recurseIntoArrays'] extends true
    ? ReadonlyArray<T[number]> extends Readonly<T>
      ? { [K in keyof T]: PartialDeep<T[K], Options> |
          (Options['allowUndefinedInNonTupleArrays'] extends false ? never : undefined) }
      : Fields<T, Options>
    : T;

// Test mutable containers first because they also satisfy the read-only interfaces.
type Collection<T, O extends PartialDeepOptions> =
  T extends Map<infer K, infer V> ? Map<PartialDeep<K, O>, PartialDeep<V, O>> :
  T extends ReadonlyMap<infer K, infer V> ? ReadonlyMap<PartialDeep<K, O>, PartialDeep<V, O>> :
  T extends Set<infer V> ? Set<PartialDeep<V, O>> :
  T extends ReadonlySet<infer V> ? ReadonlySet<PartialDeep<V, O>> :
  Fields<T, O>;

/** Omit any part of a nested record while retaining its value types. */
export type PartialDeep<T, Options extends PartialDeepOptions = {}> =
  T extends object
    ? T extends Leaf ? T
      : T extends readonly unknown[] ? Sequence<T, Options>
      : Collection<T, Options>
    : T;
