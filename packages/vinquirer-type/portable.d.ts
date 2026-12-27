/** The event, stream and abort methods used during a prompt. */
interface Source {
  on(event: string, listener: (...args: any[]) => void): unknown;
  removeListener(event: string, listener: (...args: any[]) => void): unknown;
}
interface PromptInput extends Source {
  resume(): unknown;
  pause(): unknown;
}
interface Destination extends Source {
  write(text: string): unknown;
  end(): unknown;
}
interface PromptOutput extends Destination {
  mute(): void;
  unmute(): void;
}
export interface Context {
  input?: PromptInput;
  output?: Destination;
  clearPromptOnDone?: boolean;
  signal?: {
    readonly aborted: boolean;
    readonly reason?: unknown;
    addEventListener(
      name: "abort",
      handler: () => void,
      options?: { once?: boolean },
    ): void;
    removeEventListener(name: "abort", handler: () => void): void;
  };
}

interface PendingAnswer<Answer> extends Promise<Answer> {
  /** @deprecated Pass an AbortSignal in the context instead. */
  cancel(): void;
}

export type Prompt<Answer, Options, IO = Context> = (
  options: Options,
  context?: IO,
) => PendingAnswer<Answer>;

type InputSubscription = (
  event: string,
  listener: (...values: unknown[]) => void,
) => void;

/** The portion of a live terminal session exposed by Inquirer's prompt hooks. */
export interface InquirerReadline<Input = PromptInput, Output = PromptOutput> {
  input: Input;
  output: Output;
  line: string;
  setPrompt(text: string): void;
  write(text: string): void;
  getCursorPos(): { cols: number; rows: number };
  clearLine(direction: -1 | 0 | 1): void;
  on: InputSubscription;
  removeListener: InputSubscription;
  pause(): void;
  resume(): void;
  close(): void;
}

/** Display merged configuration fields while retaining optional and readonly modifiers. */
export type Prettify<T> = T extends object
  ? { [Field in keyof T]: T[Field] }
  : T;

/** A partial theme can omit a formatter. A supplied formatter must remain callable. */
export type PartialDeep<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends object
    ? { [Field in keyof T]?: PartialDeep<T[Field]> }
    : T;
