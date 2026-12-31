"use strict";
const path = require("node:path");
require("../../../scripts/bench-browser-pairs.cjs")({
  root: path.resolve(__dirname, ".."),
  control: path.resolve(__dirname, "../../../scripts/reader-conformance"),
  description:
    "Update the settings viewer with formatted JSON and replace the token DOM",
  iterations: 60,
  workload: (pkg) => `
 import prism from "${pkg}"
 ${pkg === "prismjs" ? 'import "prismjs/components/prism-json"' : ""}
 prism.manual = true
 const settings=Array.from({length:4},(_,n)=>JSON.stringify({mode:n,panels:Array.from({length:12},(_,i)=>({id:i,open: n===i,label:"Group "+i}))},null,2))
 const code=document.createElement("pre")
 code.className="language-json"
 document.body.append(code)
 window.runCase=i=>{
   code.textContent=settings[i%4]
   prism.highlightElement(code)
   return code
 }
 window.readResult=el=>el.innerHTML
 `,
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
