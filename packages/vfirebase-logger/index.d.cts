export enum LogLevel {
  DEBUG,
  VERBOSE,
  INFO,
  WARN,
  ERROR,
  SILENT,
}
export type LogLevelString =
  | "debug"
  | "verbose"
  | "info"
  | "warn"
  | "error"
  | "silent";
export interface LogOptions {
  level: LogLevelString;
}
export type LogHandler = (
  logger: Logger,
  level: LogLevel,
  ...args: unknown[]
) => void;
export type LogCallback = (entry: {
  level: LogLevelString;
  message: string;
  args: unknown[];
  type: string;
}) => void;
export class Logger {
  constructor(name: string);
  name: string;
  logLevel: LogLevel;
  setLogLevel(level: LogLevelString | LogLevel): void;
  logHandler: LogHandler;
  userLogHandler: LogHandler | null;
  debug(...args: unknown[]): void;
  log(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}
export function setLogLevel(level: LogLevelString | LogLevel): void;
export function setUserLogHandler(
  callback: LogCallback | null,
  options?: LogOptions,
): void;
