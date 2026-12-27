import type { Duplex } from "node:stream";

/** Runtime options accepted alongside the question, including redirected streams. */
export interface Context {
  signal?: AbortSignal;
  clearPromptOnDone?: boolean;
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
}

interface PromptOutput extends Duplex {
  mute(): void;
  unmute(): void;
}

import type * as Shared from "./portable.js";
export type { Prettify, PartialDeep } from "./portable.js";
export type InquirerReadline = Shared.InquirerReadline<
  NodeJS.ReadableStream,
  PromptOutput
>;
export type Prompt<Answer, Options> = Shared.Prompt<Answer, Options, Context>;
