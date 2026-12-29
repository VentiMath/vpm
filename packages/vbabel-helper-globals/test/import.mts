import { isBrowserUpper } from "vbabel-helper-globals";
import names from "vbabel-helper-globals/data/browser-upper.json" with { type: "json" };
names.filter(isBrowserUpper);
