type Merge<T, S> = S extends null | undefined ? T : Omit<T, keyof S> & S;
type Assign<T, Args extends readonly unknown[]> = Args extends readonly [
  infer Head,
  ...infer Tail,
]
  ? Assign<Merge<T, Head>, Tail>
  : T;
declare function extend<T extends object, Args extends readonly unknown[]>(
  target: T,
  ...sources: Args
): Assign<T, Args>;
export default extend;
