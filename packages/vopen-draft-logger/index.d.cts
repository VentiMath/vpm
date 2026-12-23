export type LogLevel = "debug" | "info" | "warning" | "error" | "success";
export type LogColors = "gray" | "blue" | "yellow" | "red" | "green";
export interface LogEntry {
  timestamp: Date;
  message: unknown;
  level: LogLevel;
}
type Write = (message: unknown, ...values: unknown[]) => void;
export declare class Logger {
  constructor(name: string);
  extend(domain: string): Logger;
  only(prepare: () => void): void;
  debug: Write;
  warning: Write;
  error: Write;
  success: Write;
  info(message: unknown, ...values: unknown[]): Write;
}
