import figures, {
  type PromptSymbols,
  mainSymbols,
  fallbackSymbols,
  replaceSymbols,
} from "vinquirer-figures";
const sets: readonly PromptSymbols[] = [figures, mainSymbols, fallbackSymbols];
const labels: string[] = sets.map((s) =>
  replaceSymbols(s.tick + s.line, { useFallback: true }),
);
void labels;
// @ts-expect-error read only
figures.line = "-";
// @ts-expect-error additional box drawing symbols are outside the prompt subset
void figures.lineDouble;
