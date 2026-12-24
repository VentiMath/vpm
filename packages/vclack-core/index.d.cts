export type Action =
  | "up"
  | "down"
  | "left"
  | "right"
  | "space"
  | "enter"
  | "cancel";
export type ClackState = "initial" | "active" | "cancel" | "submit" | "error";
export interface ClackSettings {
  aliases?: Record<string, Action>;
  messages?: { cancel?: string; error?: string };
  withGuide?: boolean;
}
export const settings: {
  actions: Set<Action>;
  aliases: Map<string, Action>;
  messages: { cancel: string; error: string };
  withGuide: boolean;
};
export function updateSettings(options: ClackSettings): void;
export function isCancel(value: unknown): value is symbol;
export interface Output {
  write(message: string): unknown;
  columns?: number;
  rows?: number;
  isTTY?: boolean;
}
export interface Input {
  on(event: string, listener: (...args: any[]) => void): unknown;
  removeListener(event: string, listener: (...args: any[]) => void): unknown;
  isTTY?: boolean;
  isRaw?: boolean;
  setRawMode?(raw: boolean): unknown;
}
export interface Signal {
  readonly aborted: boolean;
  addEventListener(
    name: "abort",
    fn: () => void,
    options?: { once?: boolean },
  ): void;
  removeEventListener(name: "abort", fn: () => void): void;
}
export interface Terminal {
  input?: Input;
  output?: Output;
  signal?: Signal;
}
export function getColumns(out: Partial<Output>): number;
export function getRows(out: Partial<Output>): number;
export function wrapTextWithPrefix(
  out: Partial<Output> | undefined,
  text: string,
  prefix: string,
  first?: string,
  last?: string,
  formatter?: (line: string, index: number) => string,
): string;
export type Validate<T> =
  | ((value: T | undefined) => string | Error | undefined)
  | {
      readonly "~standard": {
        validate(value: unknown): {
          issues?: readonly { message: string }[];
          value?: unknown;
        };
      };
    };
export function runValidation<T>(
  check: Validate<T>,
  value: T | undefined,
): string | Error | undefined;
export interface PromptOptions<T, Self> extends Terminal {
  render(this: Self): string | undefined;
  validate?: Validate<T>;
  initialValue?: T;
  initialUserInput?: string;
}
interface ClackEvents<T> {
  initial: [T?];
  active: [T?];
  cancel: [T?];
  submit: [T?];
  error: [T?];
  value: [T?];
  key: [
    string | undefined,
    {
      name?: string;
      ctrl?: boolean;
      meta?: boolean;
      shift?: boolean;
      sequence?: string;
    },
  ];
  cursor: [Action];
  confirm: [boolean];
  userInput: [string];
  beforePrompt: [];
  finalize: [];
}
export class Prompt<T> {
  constructor(options: PromptOptions<T, Prompt<T>>);
  state: ClackState;
  error: string;
  value: T | undefined;
  userInput: string;
  on<K extends keyof ClackEvents<T>>(
    event: K,
    callback: (...args: ClackEvents<T>[K]) => void,
  ): void;
  once<K extends keyof ClackEvents<T>>(
    event: K,
    callback: (...args: ClackEvents<T>[K]) => void,
  ): void;
  emit<K extends keyof ClackEvents<T>>(
    event: K,
    ...args: ClackEvents<T>[K]
  ): void;
  prompt(): Promise<T | symbol | undefined>;
}
interface Choice {
  value: unknown;
  disabled?: boolean;
}
export interface SelectOptions<O extends Choice>
  extends PromptOptions<O["value"], SelectPrompt<O>> {
  options: O[];
}
export class SelectPrompt<O extends Choice> extends Prompt<O["value"]> {
  options: O[];
  cursor: number;
  constructor(options: SelectOptions<O>);
}
export interface ConfirmOptions extends PromptOptions<boolean, ConfirmPrompt> {
  active: string;
  inactive: string;
}
export class ConfirmPrompt extends Prompt<boolean> {
  readonly cursor: 0 | 1;
  constructor(options: ConfirmOptions);
}
export interface TextOptions extends PromptOptions<string, TextPrompt> {
  placeholder?: string;
  defaultValue?: string;
}
export class TextPrompt extends Prompt<string> {
  readonly cursor: number;
  readonly userInputWithCursor: string;
  constructor(options: TextOptions);
}
