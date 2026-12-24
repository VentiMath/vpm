import measure, {
  type TruncationOptions,
  type WidthOptions,
  type Result,
} from "vfast-string-truncated-width";
const truncation: TruncationOptions = {
  limit: 5,
  ellipsis: "…",
  ellipsisWidth: 1,
};
const options: WidthOptions = { controlWidth: 0, tabWidth: 2, regularWidth: 1 };
const result: Result = measure("A\tB", truncation, options);
const text: string = "A\tB".slice(0, result.index);
