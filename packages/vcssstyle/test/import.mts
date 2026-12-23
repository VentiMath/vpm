import { CSSStyleDeclaration } from "vcssstyle";
const s = new CSSStyleDeclaration();
s.display = "grid";
s.setProperty("--Color", "red", "important");
s.setProperty("margin", null);
const result: string = s.getPropertyPriority("--Color");
