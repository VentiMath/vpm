"use strict";
const { sdk } = require("./samples.cjs");
const base = "./localPackage";
const paths = [
  base + "/display-name",
  base + "/type-details/api-level",
  ...["major", "minor", "micro"].map((key) => base + "/revision/" + key),
];
function fields(tree) {
  return [
    tree.find(base)?.get("path"),
    ...paths.map((path) => tree.find(path)?.text),
  ];
}
function documents() {
  const all = [];
  for (let level = 21; level <= 39; level++) {
    const xml = sdk(level);
    all.push(
      xml,
      xml.replace(/<minor>.*<\/micro>/, ""),
      xml.replace(/<micro>.*<\/micro>/, ""),
      xml.replace(/<type-details .*?<\/type-details>/, ""),
      xml.replace(/<display-name>.*<\/display-name>/, "<display-name/>"),
      xml.replace(/ path="[^"]*"/, ""),
      xml.replace(/<revision>.*<\/revision>/, ""),
      xml.replace(/<api-level>.*<\/api-level>/, "<api-level/>"),
      xml.replace(
        /<display-name>.*<\/display-name>/,
        "<display-name>Tools <!-- note --><![CDATA[<Preview>]]> &#x1F4D2;</display-name>",
      ),
    );
  }
  all.push(
    "<repository/>",
    "<repository><localPackage/></repository>",
    '<repository><localPackage path="first"/><localPackage path="second"><display-name>Other</display-name></localPackage></repository>',
    '<repository>before<localPackage path="a">start<revision><major>1</major>.<minor>0</minor></revision>after</localPackage>end</repository>',
  );
  return all;
}
module.exports = { fields, documents, paths };
