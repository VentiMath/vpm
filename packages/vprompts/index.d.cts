declare function ask<K extends string = string, V = unknown>(
  questions: ask.Question<K, V> | readonly ask.Question<K, V>[],
  options?: ask.Options<K, V>,
): Promise<ask.Answers<K>>;
declare namespace ask {
  type Answers<K extends string = string> = Partial<Record<K, unknown>>;
  interface Input {
    isTTY?: boolean;
    isRaw?: boolean;
    readableFlowing?: boolean | null;
    readableEnded?: boolean;
    destroyed?: boolean;
    setRawMode?(value: boolean): unknown;
    pause?(): unknown;
    resume?(): unknown;
    on(event: string, listener: (...args: any[]) => void): unknown;
    off(event: string, listener: (...args: any[]) => void): unknown;
  }
  interface Output {
    write(text: string): unknown;
    columns?: number;
    rows?: number;
    isTTY?: boolean;
  }
  interface Choice<V = unknown> {
    title: string;
    value: V;
  }
  type Question<K extends string = string, V = unknown> = {
    name: K;
    message: string;
    stdin?: Input;
    stdout?: Output;
  } & (
    | { type: "text"; initial?: string }
    | { type: "confirm"; initial?: boolean }
    | {
        type: "select";
        initial?: number;
        choices: readonly Choice<V>[];
        optionsPerPage?: number;
      }
  );
  interface Options<K extends string = string, V = unknown> {
    onCancel?(
      question: Question<K, V>,
      answers: Answers<K>,
    ): boolean | void | Promise<boolean | void>;
    onSubmit?(
      question: Question<K, V>,
      answer: unknown,
      answers: Answers<K>,
    ): boolean | void | Promise<boolean | void>;
  }
  const prompt: typeof ask;
  function inject(values: readonly unknown[]): void;
}
export = ask;
