interface Result {
  pass: boolean;
  message(): string;
}
export declare function toHaveAttribute(
  received: unknown,
  name: string,
  expected?: unknown,
): Result;
export declare function toHaveTextContent(
  received: unknown,
  text: string | RegExp,
  options?: { normalizeWhitespace?: boolean },
): Result;
export declare function toHaveClass(
  received: unknown,
  ...classes: (string | RegExp | { exact: boolean })[]
): Result;
export declare function toBeInTheDocument(received: unknown): Result;
export declare function toBeEmptyDOMElement(received: unknown): Result;
export declare function toContainElement(
  received: unknown,
  element: unknown,
): Result;
export declare function toHaveFocus(received: unknown): Result;
export declare function toHaveFormValues(
  received: unknown,
  values: Readonly<Record<string, unknown>>,
): Result;
