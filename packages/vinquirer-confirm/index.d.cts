import type { Prompt, PartialDeep } from "vinquirer-type/portable";
import type { Theme } from "vinquirer-core";
export interface ConfirmConfig {
  message: string;
  default?: boolean;
  transformer?: (answer: boolean) => string;
  theme?: PartialDeep<Theme>;
}
declare const confirm: Prompt<boolean, ConfirmConfig>;
export default confirm;
