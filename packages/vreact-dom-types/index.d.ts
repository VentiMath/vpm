import type { Key, ReactNode, ReactPortal } from "vreact-types";

export as namespace ReactDOM;
export const version: string;

// A portal targets a host inside a document, including a shadow root.
export function createPortal(
  children: ReactNode,
  container: Element | DocumentFragment,
  key?: Key | null,
): ReactPortal;

export function flushSync<Result>(work: () => Result): Result;
export function unstable_batchedUpdates(work: () => void): void;
export function unstable_batchedUpdates<T>(
  work: (value: T) => void,
  value: T,
): void;

export type FormStatus =
  | { pending: false; data: null; method: null; action: null }
  | {
      pending: true;
      data: FormData;
      method: string;
      action: string | ((data: FormData) => void | Promise<void>);
    };
export function useFormStatus(): FormStatus;
export function requestFormReset(form: HTMLFormElement): void;
