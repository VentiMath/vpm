// Precompiled component inputs. Preserve the slot and token metadata that
// Astryx exposes through its public types without requiring its compiler.
declare const slot: unique symbol;
declare const token: unique symbol;
export type StyleXClassNameFor<
  Name extends string,
  Value = unknown,
> = string & { readonly [slot]: readonly [Name, Value] };
export type StyleXVar<Value = unknown> = string & { readonly [token]: Value };
export type VarGroup<T> = {
  readonly [K in keyof T]: T[K] extends object
    ? VarGroup<T[K]>
    : StyleXVar<T[K]>;
};
export type InlineStyles = Readonly<
  Record<string, string | number | null | undefined>
>;
export type CompiledStyles = Readonly<{
  $$css?: true | string;
  [key: string]: string | true | null | undefined;
}>;
export type StyleXStyles =
  | CompiledStyles
  | InlineStyles
  | boolean
  | null
  | undefined
  | readonly StyleXStyles[];
export type StyleXProps = Readonly<{
  className?: string;
  style?: Readonly<Record<string, string | number>>;
  "data-style-src"?: string;
}>;
export type StyleXAttrs = Readonly<{
  class?: string;
  style?: string;
  "data-style-src"?: string;
}>;
export declare function props(...styles: StyleXStyles[]): StyleXProps;
export declare function attrs(...styles: StyleXStyles[]): StyleXAttrs;
export declare function defineMarker(): CompiledStyles;
