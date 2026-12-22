export interface DOMAssertions<R> {
  toHaveAttribute(name: string, expected?: unknown): R;
  toHaveTextContent(
    text: string | RegExp,
    options?: { normalizeWhitespace?: boolean },
  ): R;
  toHaveClass(...classes: (string | RegExp | { exact: boolean })[]): R;
  toBeInTheDocument(): R;
  toBeEmptyDOMElement(): R;
  toContainElement(element: unknown): R;
  toHaveFocus(): R;
  toHaveFormValues(values: Readonly<Record<string, unknown>>): R;
}
declare module "bun:test" {
  interface Matchers<T> extends DOMAssertions<void> {}
}
declare global {
  namespace jest {
    interface Matchers<R, T> extends DOMAssertions<R> {}
  }
}
