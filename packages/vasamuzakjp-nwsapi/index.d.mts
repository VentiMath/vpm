declare function createEngine<
  D extends { readonly documentElement: object | null },
>(options: {
  document: D;
  DOMException?: new (message?: string, name?: string) => Error;
  console?: { error(message: string): void };
}): createEngine.Engine<NonNullable<D["documentElement"]>>;
declare namespace createEngine {
  interface Options {
    LOGERRORS?: boolean;
    VERBOSITY?: boolean;
  }
  type Visitor<E> = (element: E) => boolean | void;
  interface Engine<E> {
    readonly Version: string;
    configure(options: Options): boolean;
    configure(key: keyof Options): boolean;
    select(selector: string, root?: object, callback?: Visitor<E>): E[];
    first(selector: string, root?: object, callback?: Visitor<E>): E | null;
    match(selector: string, element: E, callback?: Visitor<E>): boolean;
    closest(selector: string, element: E, callback?: Visitor<E>): E | null;
  }
}
export default createEngine;
