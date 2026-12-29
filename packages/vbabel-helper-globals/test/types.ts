import { isBuiltin } from "vbabel-helper-globals";
import lower = require("vbabel-helper-globals/data/builtin-lower.json");
const builtin: boolean = isBuiltin(lower[0]);
// @ts-expect-error names are strings
isBuiltin(2);
