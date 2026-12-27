declare function y18n(options?: y18n.Options): y18n.Messages;
declare namespace y18n {
  interface Options {
    locale?: string;
    directory?: string;
    fallbackToLanguage?: boolean;
    updateFiles?: false;
  }
  type Translation = string | { one?: string; other?: string };
  interface Messages {
    readonly locale: string;
    __(key: string | TemplateStringsArray, ...args: unknown[]): string;
    __n(
      single: string,
      plural: string,
      count: number,
      ...args: unknown[]
    ): string;
    getLocale(): string;
    setLocale(name: string): void;
    updateLocale(values: Readonly<Record<string, Translation>>): void;
  }
}
export = y18n;
