import Default, {
  Typography,
  oneHalf,
  multiplication,
  type TypographyOptions,
} from "vtiptap-extension-typography";
import type { Extensions, InputRule } from "@tiptap/core";
const options: Partial<TypographyOptions> = {
  emDash: false,
  ellipsis: "…",
  doubleQuotes: { rtl: { open: "»", close: "«" } },
};
const configured: Extensions = [Typography.configure(options)];
const extension: Extensions = [Default];
const shortcuts: InputRule[] = [oneHalf(), multiplication("·")];
// @ts-expect-error only false disables the rule
Typography.configure({ oneHalf: true });
