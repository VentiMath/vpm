import type { Duplex } from "node:stream";

/** Runtime options accepted alongside the question, including redirected streams. */
export interface Context {
  signal?: AbortSignal;
  clearPromptOnDone?: boolean;
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
}

interface PendingAnswer<Answer> extends Promise<Answer> {
  /** @deprecated Pass an AbortSignal in the context instead. */
  cancel(): void;
}

export type Prompt<Answer, Options> = (
  options: Options,
  context?: Context,
) => PendingAnswer<Answer>;

interface PromptOutput extends Duplex {
  mute(): void;
  unmute(): void;
}

type InputSubscription = (
  event: string,
  listener: (...values: unknown[]) => void,
) => void;

/** The portion of a live terminal session exposed by Inquirer's prompt hooks. */
export interface InquirerReadline {
  input: NodeJS.ReadableStream;
  output: PromptOutput;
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
