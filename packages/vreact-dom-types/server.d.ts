import type { ReactNode } from "vreact-types";

export const version: string;
export interface ServerOptions {
  identifierPrefix?: string;
}

export function renderToStaticMarkup(
  content: ReactNode,
  options?: ServerOptions,
): string;
export function renderToString(
  content: ReactNode,
  options?: ServerOptions,
): string;
