export type Scalar = string | number | boolean | bigint;
export type Attributes = Readonly<Record<string, Scalar>>;
export interface Format {
  pretty?: boolean;
  indent?: string;
  newline?: string;
  offset?: number;
  allowEmpty?: boolean;
}
export interface Element {
  readonly name: string;
  ele(name: string, value?: Scalar): Element;
  ele(name: string, attributes: Attributes, text?: Scalar): Element;
  att(name: string, value: Scalar): this;
  att(attributes: Attributes): this;
  txt(value: Scalar): this;
  raw(fragment: string): this;
  up(): Element;
  dec(version?: "1.0", encoding?: string, standalone?: boolean): Element;
  dtd(system: string): Element;
  dtd(pub: string, system: string): Element;
  end(options?: Format): string;
}
type Choice = (node: Element, options: Format, depth: number) => boolean;
interface Writer {
  explicitClose: Choice;
}
export interface Options {
  headless?: boolean;
  writer?: Writer;
  invalidCharReplacement?: string;
  version?: "1.0";
  encoding?: string;
  standalone?: boolean;
  pubID?: string;
  sysID?: string;
  allowSurrogateChars?: boolean;
}
export function stringWriter(options?: {
  writer?: {
    element?(
      this: { _element: Choice },
      node: Element,
      options: Format,
      depth: number,
    ): boolean;
  };
}): Writer;
export function create(
  name: string,
  ...options: (Options | null | undefined)[]
): Element;
