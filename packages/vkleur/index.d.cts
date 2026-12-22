declare namespace kleur {
  interface Color {
    (): Kleur;
    (value: string | number | boolean | null): string;
  }
  type Kleur = Record<
    | "reset"
    | "bold"
    | "dim"
    | "italic"
    | "underline"
    | "inverse"
    | "hidden"
    | "strikethrough"
    | "black"
    | "red"
    | "green"
    | "yellow"
    | "blue"
    | "magenta"
    | "cyan"
    | "white"
    | "gray"
    | "grey"
    | "bgBlack"
    | "bgRed"
    | "bgGreen"
    | "bgYellow"
    | "bgBlue"
    | "bgMagenta"
    | "bgCyan"
    | "bgWhite",
    Color
  >;
}
declare const kleur: kleur.Kleur & { enabled: boolean };
export = kleur;
