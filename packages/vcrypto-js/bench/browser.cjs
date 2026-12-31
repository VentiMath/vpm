"use strict";
const path = require("node:path");
require("../../../scripts/bench-browser-pairs.cjs")({
  root: path.resolve(__dirname, ".."),
  control: path.resolve(__dirname, "../../../scripts/crypto-js-conformance"),
  description:
    "50-entry paper version, including label serialization and hexadecimal output",
  iterations: 750,
  workload: (pkg) => `
 import hash from "${pkg}/sha256"
 const papers = Array.from({length:4},(_,p)=>Array.from({length:50},(_,i)=>({label:String(i+1),id:"fixture-α-"+p+"-"+i})))
 window.runCase=i=>hash(JSON.stringify(papers[i%4].map(row=>[row.label,row.id]))).toString()
 window.readResult=id=>id
 `,
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
