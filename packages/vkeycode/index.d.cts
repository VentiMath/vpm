declare function keycode(name: string): number | undefined;
declare function keycode(value: number | keycode.KeyEvent): string | undefined;
declare function keycode(value: unknown): string | number | undefined;
declare namespace keycode {
  interface KeyEvent {
    readonly key?: string;
    readonly which?: number;
    readonly keyCode?: number;
    readonly charCode?: number;
    readonly isComposing?: boolean;
  }
  const codes: Readonly<Record<string, number | undefined>>;
  const names: Readonly<Record<number, string | undefined>>;
  const code: typeof codes;
  const title: typeof names;
  const aliases: typeof codes;
  function isEventKey(event: KeyEvent, expected: number | string): boolean;
}
export = keycode;
