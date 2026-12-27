declare function create(options?: create.Options): create.Display;
declare namespace create {
  interface Options {
    width?: number;
    wrap?: boolean;
  }
  interface Column {
    text: string;
    padding?: readonly [number, number, number, number];
    width?: number;
    border?: boolean;
    align?: "left" | "center" | "right";
  }
  type Row = Column[] & { span?: boolean };
  interface Display {
    width: number;
    wrap: boolean;
    rows: Row[];
    div(...columns: (string | Column)[]): Row;
    span(...columns: (string | Column)[]): void;
    resetOutput(): void;
    toString(): string;
  }
}
export = create;
