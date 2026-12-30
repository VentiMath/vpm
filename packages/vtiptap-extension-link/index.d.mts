import type { Mark } from "@tiptap/core";
export interface LinkAttributes {
  href: string;
  target?: string | null;
  rel?: string | null;
  class?: string | null;
  title?: string | null;
}
export interface LinkProtocolOptions {
  scheme: string;
  optionalSlashes?: boolean;
}
export type Protocol = string | LinkProtocolOptions;
export interface LinkOptions {
  HTMLAttributes: Record<string, unknown>;
  protocols: Protocol[];
  defaultProtocol: string;
  autolink: boolean;
  linkOnPaste: boolean;
  openOnClick: boolean;
  enableClickSelection: boolean;
  isAllowedUri: (
    href: string,
    context: {
      defaultValidate: (href: string) => boolean;
      protocols: Protocol[];
      defaultProtocol: string;
    },
  ) => boolean;
  shouldAutoLink: (href: string) => boolean;
  validate: (href: string) => boolean;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    link: {
      setLink: (attributes: LinkAttributes) => ReturnType;
      toggleLink: (attributes?: LinkAttributes) => ReturnType;
      unsetLink: () => ReturnType;
    };
  }
}
export declare function isAllowedUri(
  href: string | undefined,
  protocols?: Protocol[],
): boolean;
export declare const pasteRegex: RegExp;
export declare const Link: Mark<LinkOptions>;
export default Link;
