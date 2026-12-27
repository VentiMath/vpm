import type { ConfirmConfig } from "./index.cjs";
import type { Prompt } from "vinquirer-type/portable";
export type { ConfirmConfig };
declare const confirm: Prompt<boolean, ConfirmConfig>;
export default confirm;
