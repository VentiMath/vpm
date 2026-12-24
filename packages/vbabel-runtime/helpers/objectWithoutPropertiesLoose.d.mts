declare function without<T, const K extends readonly string[]>(
  input: T,
  excluded: K,
): T extends null | undefined
  ? {}
  : Pick<T, Exclude<Extract<keyof T, string>, K[number]>>;
export default without;
