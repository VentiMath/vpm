/** Copy configuration records and lists. Callbacks and instances retain identity by default. */
declare function cloneDeep<T>(input: T, instanceClone?: boolean): T;
/** The callback replaces object records and may change the result type. */
declare function cloneDeep(
  input: unknown,
  instanceClone: (value: object) => unknown,
): unknown;
export = cloneDeep;
