interface Rule {
  [property: string]: string | Rule;
}
declare const typography: {
  handler(api: {
    theme(key: "colors.gray"): Record<string, string> | undefined;
    addComponents(rules: Record<string, Rule>): void;
  }): void;
};
export = typography;
