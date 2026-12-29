import type { Component, ErrorInfo, ReactNode } from "vreact-types";

export const version: string;
export type Container = Document | DocumentFragment | Element;

type Stack = Pick<ErrorInfo, "componentStack">;
export interface RootOptions {
  identifierPrefix?: string;
  onUncaughtError?: (error: unknown, info: Stack) => void;
  onCaughtError?: (
    error: unknown,
    info: Stack & { errorBoundary?: Component<unknown, {}> },
  ) => void;
  onRecoverableError?: (error: unknown, info: ErrorInfo) => void;
}

export type HydrationOptions = RootOptions;
export interface Root {
  render(content: ReactNode): void;
  unmount(): void;
}

export function createRoot(container: Container, options?: RootOptions): Root;
export function hydrateRoot(
  container: Document | Element,
  content: ReactNode,
  options?: HydrationOptions,
): Root;
