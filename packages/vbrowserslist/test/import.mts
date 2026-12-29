import list from "vbrowserslist";
const targets: string[] = list(["defaults", "not ie 11"] as const);
const percent: number = list.coverage(targets);
