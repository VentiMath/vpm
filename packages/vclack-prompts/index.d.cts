import type { Terminal, Validate } from "vclack-core";
export { isCancel, settings, updateSettings } from "vclack-core";
export interface CommonOptions extends Terminal {
  withGuide?: boolean;
}
export interface Option<T> {
  value: T;
  label?: string;
  hint?: string;
  disabled?: boolean;
}
export interface SelectOptions<T> extends CommonOptions {
  message: string;
  options: Option<T>[];
  initialValue?: T;
  maxItems?: number;
}
export function select<T>(opts: SelectOptions<T>): Promise<T | symbol>;
export interface ConfirmOptions extends CommonOptions {
  message: string;
  initialValue?: boolean;
  active?: string;
  inactive?: string;
}
export function confirm(opts: ConfirmOptions): Promise<boolean | symbol>;
export interface TextOptions extends CommonOptions {
  message: string;
  placeholder?: string;
  initialValue?: string;
  defaultValue?: string;
  validate?: Validate<string>;
}
export function text(opts: TextOptions): Promise<string | symbol>;
export function intro(title?: string, options?: CommonOptions): void;
export function outro(title?: string, options?: CommonOptions): void;
export function cancel(title?: string, options?: CommonOptions): void;
export function note(
  message?: string,
  title?: string,
  options?: CommonOptions,
): void;
export interface LogMessageOptions extends CommonOptions {
  symbol?: string;
  secondarySymbol?: string;
  spacing?: number;
}
type Print = (message: string, options?: LogMessageOptions) => void;
export const log: {
  message(message: string | string[], options?: LogMessageOptions): void;
  info: Print;
  step: Print;
  warn: Print;
  warning: Print;
  error: Print;
  success: Print;
};
export interface SpinnerOptions extends CommonOptions {
  frames?: string[];
  delay?: number;
  onCancel?: () => void;
  cancelMessage?: string;
  errorMessage?: string;
  styleFrame?: (frame: string) => string;
}
export interface SpinnerResult {
  start(msg?: string): void;
  message(msg?: string): void;
  stop(msg?: string): void;
  cancel(msg?: string): void;
  error(msg?: string): void;
  clear(): void;
  readonly isCancelled: boolean;
}
export function spinner(options?: SpinnerOptions): SpinnerResult;
