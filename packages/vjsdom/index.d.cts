/** DOM declarations support applications that already check against lib.dom. */
export type DOMWindow = Window & typeof globalThis;
export interface Options {
  url?: string | URL;
  referrer?: string;
  contentType?: "text/html";
  pretendToBeVisual?: boolean;
  runScripts?: "outside-only";
  virtualConsole?: VirtualConsole;
  beforeParse?: (window: DOMWindow) => void;
}
export class VirtualConsole {
  on(event: string, listener: (...args: unknown[]) => void): this;
  once(event: string, listener: (...args: unknown[]) => void): this;
  off(event: string, listener: (...args: unknown[]) => void): this;
  emit(event: string, ...args: unknown[]): boolean;
  forwardTo(output: Partial<Console>, options?: { jsdomErrors?: "none" }): this;
}
export class JSDOM {
  constructor(html?: string, options?: Options);
  readonly window: DOMWindow;
  readonly virtualConsole: VirtualConsole;
  serialize(): string;
  reconfigure(options: { url: string | URL }): void;
  getInternalVMContext(): object;
  static fragment(html: string): DocumentFragment;
}
