export interface Entry {
  syntax: string;
}
export interface AtRule extends Entry {
  descriptors?: Record<string, Entry>;
}
export declare const css: {
  properties: Record<string, Entry>;
  syntaxes: Record<string, Entry>;
  atRules: Record<string, AtRule>;
};
