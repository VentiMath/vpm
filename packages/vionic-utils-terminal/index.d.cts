export interface TerminalInfo {
  readonly ci: boolean;
  readonly shell: string;
  readonly tty: boolean;
  readonly windows: boolean;
}
export const CI_ENVIRONMENT_VARIABLES: readonly string[];
export const CI_ENVIRONMENT_VARIABLES_DETECTED: string[];
export const TERMINAL_INFO: TerminalInfo;
export const TTY_WIDTH: number;
export function indent(n?: number): string;
export function prettyPath(p: string): string;
export function expandPath(p: string): string;
export function stringWidth(value: string): number;
export function stripAnsi(value: string): string;
export function sliceAnsi(value: string, start: number, end?: number): string;
export interface WordWrapOptions {
  width?: number;
  indentation?: number;
  append?: string;
}
export function wordWrap(msg: string, options?: WordWrapOptions): string;
export function generateFillSpaceStringList(
  list: readonly string[],
  optimalLength?: number,
  fillCharacter?: string,
): string[];
export interface ColumnarOptions {
  hsep?: string;
  vsep?: string;
  headers?: readonly string[];
}
export function columnar(
  rows: readonly (readonly string[])[],
  options?: ColumnarOptions,
): string;
export class Cursor {
  static stream: { isTTY?: boolean; write(text: string): unknown };
  static toggle(): void;
  static show(): void;
  static hide(): void;
}
export class EscapeCode {
  static cursorLeft(): string;
  static cursorUp(count?: number): string;
  static cursorDown(count?: number): string;
  static cursorForward(count?: number): string;
  static cursorBackward(count?: number): string;
  static cursorHide(): string;
  static cursorShow(): string;
  static eraseLine(): string;
  static eraseLines(count: number): string;
  static eraseUp(): string;
  static eraseDown(): string;
  static eraseScreen(): string;
}
declare const api: {
  CI_ENVIRONMENT_VARIABLES: typeof CI_ENVIRONMENT_VARIABLES;
  CI_ENVIRONMENT_VARIABLES_DETECTED: typeof CI_ENVIRONMENT_VARIABLES_DETECTED;
  TERMINAL_INFO: TerminalInfo;
  TTY_WIDTH: number;
  indent: typeof indent;
  prettyPath: typeof prettyPath;
  expandPath: typeof expandPath;
  generateFillSpaceStringList: typeof generateFillSpaceStringList;
  columnar: typeof columnar;
  wordWrap: typeof wordWrap;
  stripAnsi: typeof stripAnsi;
  stringWidth: typeof stringWidth;
  sliceAnsi: typeof sliceAnsi;
  EscapeCode: typeof EscapeCode;
  Cursor: typeof Cursor;
};
export default api;
