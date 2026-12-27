import type {
  PartialDeep,
  Prompt,
  InquirerReadline,
} from "vinquirer-type/portable";
export type {
  PartialDeep,
  Prompt,
  InquirerReadline,
  Context,
} from "vinquirer-type/portable";

export type Status = "idle" | "loading" | "done" | (string & {});
type Style = (text: string) => string;
export type Theme<Extension extends object = object> = Extension & {
  prefix: string | { idle: string; done: string; [status: string]: string };
  spinner: { interval: number; frames: string[] };
  style: Record<
    "answer" | "error" | "defaultAnswer" | "help" | "highlight" | "key",
    Style
  > & { message(text: string, status: Status): string };
};
export interface KeypressEvent {
  name: string;
  ctrl: boolean;
  sequence?: string;
  meta?: boolean;
  shift?: boolean;
}
export declare function createPrompt<Value, Options>(
  view: (
    options: Options,
    done: (value: Value) => void,
  ) => string | [string, string?],
): Prompt<Value, Options>;
export declare function makeTheme<Extension extends object = object>(
  ...sources: (PartialDeep<Theme<Extension>> | undefined)[]
): Theme<Extension>;
export declare function usePrefix(options?: {
  theme?: Theme;
  status?: Status;
}): string;
export declare function useEffect(
  effect: (rl: InquirerReadline) => void | (() => void),
  deps: readonly unknown[],
): void;
export declare function useState<T>(
  initial: T | (() => T),
): [T, (next: T) => void];
export declare function useState<T = undefined>(): [
  T | undefined,
  (next?: T) => void,
];
export declare function useRef<T>(initial: T): { current: T };
export declare function useRef<T = undefined>(): { current: T | undefined };
export declare function useMemo<T>(
  compute: () => T,
  deps: readonly unknown[],
): T;
export declare function useKeypress(
  handler: (key: KeypressEvent, rl: InquirerReadline) => void | Promise<void>,
): void;
export declare function isEnterKey(key: KeypressEvent): boolean;
export declare function isTabKey(key: KeypressEvent): boolean;
export declare class Separator {
  constructor(label?: string);
  type: "separator";
  separator: string;
  static isSeparator(value: unknown): boolean;
}
export declare class AbortPromptError extends Error {
  constructor(options?: { cause?: unknown });
}
export declare class CancelPromptError extends Error {
  constructor();
}
export declare class ExitPromptError extends Error {}
export declare class HookError extends Error {}
export declare class ValidationError extends Error {}
