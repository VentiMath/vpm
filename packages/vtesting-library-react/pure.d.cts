import type * as React from "react";
import type { RootOptions } from "react-dom/client";
import type * as dom from "vtesting-library-dom";
export * from "vtesting-library-dom";
export interface Config extends dom.Config {
  reactStrictMode: boolean;
}
export type ConfigFn = (config: Config) => Partial<Config>;
export declare function configure(options: Partial<Config> | ConfigFn): void;
export declare function getConfig(): Config;
export declare const act: typeof React.act;
export declare function cleanup(): void;
type Wrapper = React.JSXElementConstructor<{ children: React.ReactNode }>;
type DefaultQueries = typeof dom.queries;
type Host = Element | DocumentFragment;
export interface RenderOptions<
  Q extends dom.Queries = DefaultQueries,
  C extends Host = HTMLElement,
  B extends Host = C,
> extends Pick<RootOptions, "onCaughtError" | "onRecoverableError"> {
  container?: C;
  baseElement?: B;
  queries?: Q;
  reactStrictMode?: boolean;
  wrapper?: Wrapper;
  hydrate?: boolean;
  legacyRoot?: false;
}
export type RenderResult<
  Q extends dom.Queries = DefaultQueries,
  C extends Host = HTMLElement,
  B extends Host = C,
> = dom.BoundFunctions<Q> & {
  container: C;
  baseElement: B;
  unmount(): void;
  rerender(ui: React.ReactNode): void;
  debug(
    element?: Host | Host[],
    maxLength?: number,
    options?: dom.prettyFormat.OptionsReceived,
  ): void;
  asFragment(): DocumentFragment;
};
export declare function render<
  Q extends dom.Queries = DefaultQueries,
  C extends Host = HTMLElement,
  B extends Host = C,
>(ui: React.ReactNode, options?: RenderOptions<Q, C, B>): RenderResult<Q, C, B>;
// ReturnType<typeof render> must retain the concrete built-in queries.
export declare function render(
  ui: React.ReactNode,
  options?: RenderOptions,
): RenderResult;
export interface RenderHookOptions<Props> extends RenderOptions {
  initialProps?: Props;
}
export interface RenderHookResult<Result, Props> {
  result: { current: Result };
  unmount(): void;
  rerender(next?: Props): void;
}
export declare function renderHook<Result, Props = void>(
  callback: (props: Props) => Result,
  options?: RenderHookOptions<Props>,
): RenderHookResult<Result, Props>;
