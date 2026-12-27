declare namespace Pend {
  type Done = (error?: Error | null) => void;
  type Task = (done: Done) => void;
}
declare class Pend {
  max: number;
  readonly pending: number;
  readonly error: Error | null | undefined;
  go(task: Pend.Task): void;
  hold(): Pend.Done;
  wait(listener: (error: Error | null | undefined) => void): void;
}
export = Pend;
