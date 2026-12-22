declare function serialize(
  node: { readonly nodeType: number },
  options?: { requireWellFormed?: boolean },
): string;
export = serialize;
