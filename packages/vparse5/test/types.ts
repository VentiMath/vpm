import p = require("vparse5");
const d: p.Document = p.parse("<p>x");
const content: string = p.serialize(d);
if (p.defaultTreeAdapter.isElementNode(d.childNodes[0]))
  p.parseFragment(d.childNodes[0], "text");
// @ts-expect-error The input must be markup
p.parse(1);
