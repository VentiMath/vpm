import type { WordWrapOptions } from "vionic-utils-terminal";
export {
  TTY_WIDTH,
  indent,
  sliceAnsi,
  stringWidth,
  stripAnsi,
  wordWrap,
} from "vionic-utils-terminal";
export type ColorFunction = (text: string) => string;
export const LOGGER_LEVELS: Readonly<{
  DEBUG: 10;
  INFO: 20;
  WARN: 30;
  ERROR: 40;
}>;
export type LoggerLevel = keyof typeof LOGGER_LEVELS;
export type LoggerLevelWeight = number;
export type LoggerColors = Record<LoggerLevel, ColorFunction>;
export interface Colors {
  strong: ColorFunction;
  weak: ColorFunction;
  input: ColorFunction;
  success: ColorFunction;
  failure: ColorFunction;
  ancillary: ColorFunction;
  log: LoggerColors;
}
export const NO_COLORS: Colors;
export const ICON_SUCCESS: string;
export const ICON_FAILURE: string;
export class Spinner {
  constructor(frames?: string[]);
  frames: string[];
  i: number;
  frame(): string;
}
export interface TaskResult {
  elapsedTime: [number, number];
  success: boolean;
}
export interface TaskOptions {
  msg?: string;
  tickInterval?: number;
}
declare class Events<Payload> {
  on<K extends keyof Payload>(event: K, cb: (value: Payload[K]) => void): this;
  once<K extends keyof Payload>(
    event: K,
    cb: (value: Payload[K]) => void,
  ): this;
  off<K extends keyof Payload>(event: K, cb: (value: Payload[K]) => void): this;
}
export class Task extends Events<{
  tick: void;
  clear: void;
  end: TaskResult;
  success: void;
  failure: void;
}> {
  constructor(opts?: TaskOptions);
  msg: string;
  running: boolean;
  progressRatio?: number;
  tickInterval?: number;
  start(): this;
  tick(): this;
  progress(done: number, total: number): this;
  clear(): this;
  succeed(): this;
  fail(): this;
  end(): this;
}
export class TaskChain extends Events<{
  next: Task;
  end: Task | undefined;
  failure: Task | undefined;
}> {
  constructor(opts?: { taskOptions?: TaskOptions });
  next(msg: string): Task;
  end(): this;
  fail(): this;
}
export interface OutputStream {
  write(msg: string): boolean;
  columns?: number;
}
export interface StreamOutputStrategyOptions {
  stream?: OutputStream;
  colors?: Colors;
}
export interface OutputStrategy {
  readonly stream: OutputStream;
  readonly colors: Colors;
  write(msg: string): boolean;
  createTaskChain(): TaskChain;
}
export class StreamOutputStrategy implements OutputStrategy {
  constructor(opts?: StreamOutputStrategyOptions);
  readonly stream: OutputStream;
  readonly colors: Colors;
  write(msg: string): boolean;
  createTaskChain(): TaskChain;
}
export class TTYOutputStrategy extends StreamOutputStrategy {}
export interface CreateTaggedFormatterOptions {
  titleize?: false;
  tags?: ReadonlyMap<number, string>;
  wrap?: boolean | WordWrapOptions;
}
export interface CreateDefaultLoggerOptions {
  output?: OutputStrategy;
  formatterOptions?: CreateTaggedFormatterOptions;
  level?: number;
}
export interface LogRecord {
  logger: Logger;
  level?: number;
  format?: boolean;
  msg: string;
}
export class Logger {
  constructor(opts?: CreateDefaultLoggerOptions);
  level: number;
  createRecord(msg: string, level?: number, format?: boolean): LogRecord;
  log(record: LogRecord): void;
  msg(text: string): void;
  debug(text: string): void;
  info(text: string): void;
  warn(text: string): void;
  error(text: string): void;
}
export function createDefaultLogger(
  options?: CreateDefaultLoggerOptions,
): Logger;
