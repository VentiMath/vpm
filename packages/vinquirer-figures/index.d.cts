export type PromptSymbols = Readonly<
  Record<
    | "line"
    | "questionMarkPrefix"
    | "pointerSmall"
    | "bullet"
    | "ellipsis"
    | "arrowUp"
    | "arrowDown"
    | "arrowLeft"
    | "arrowRight"
    | "tick"
    | "cross"
    | "info"
    | "warning"
    | "pointer"
    | "radioOn"
    | "radioOff"
    | "checkboxOn"
    | "checkboxOff",
    string
  >
>;
export declare const mainSymbols: PromptSymbols, fallbackSymbols: PromptSymbols;
declare const figures: PromptSymbols;
export default figures;
export declare function replaceSymbols(
  text: string,
  options?: { useFallback?: boolean },
): string;
