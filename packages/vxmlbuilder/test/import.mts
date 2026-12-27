import api, { create, type Format } from "vxmlbuilder";
const options: Format = { pretty: true, indent: "  " };
const doc = api.create("feature", { headless: true });
const outputs: string[] = [
  doc.ele("param", { name: "demo" }).end(options),
  create("x", null, undefined, { headless: true }).end(),
];
void outputs;
