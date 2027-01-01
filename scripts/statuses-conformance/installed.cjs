"use strict";

const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");

// Resolve through the mock worker package. A workspace copy on the test
// runner's search path must never satisfy this check.
module.exports = function checkStatusDependency(dir, run) {
  const consumer = createRequire(path.join(dir, "package.json"));
  const fromWorker = createRequire(consumer.resolve("vmsw"));
  const entry = path.dirname(fromWorker.resolve("vstatuses"));
  assert.equal(
    fs.realpathSync(entry),
    fs.realpathSync(path.join(dir, "node_modules/vstatuses")),
  );
  const env = { VPM_STATUSES_ENTRY: entry };
  const tests = path.resolve(
    __dirname,
    "../../packages/vstatuses/test/status.test.cjs",
  );
  const suite = path.join(__dirname, "run.cjs");
  const client = path.join(dir, "status-client.mjs");
  fs.writeFileSync(
    client,
    `import assert from "node:assert/strict";
import {HttpResponse} from "vmsw";
import {message, isEmpty} from "vstatuses";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
assert.equal(require('vstatuses').message,message);
assert(Object.isFrozen(message));
for(const [status, phrase] of [[200,'OK'],[201,'Created'],[401,'Unauthorized'],[404,'Not Found'],[500,'Internal Server Error']]){
 assert.equal(message[status],phrase);
 const reply=HttpResponse.json({status},{status});
 assert.equal(reply.status,status);
 assert.equal(reply.statusText,phrase);
 assert.deepEqual(await reply.json(),{status});
}
for(const status of [204,205,304]){
 assert(isEmpty(status));
 const empty=new HttpResponse(null,{status});
 assert.equal(empty.body,null);
 assert.equal(empty.statusText,message[status]);
}
assert.equal(new HttpResponse(null,{status:404,statusText:'Missing record'}).statusText,'Missing record');
assert.equal(new HttpResponse(null,{status:599}).statusText,'');
`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, [runtime === "node" ? "--test" : "test", tests], dir, env);
    for (const flags of [[], ["--legacy"]])
      run(runtime, [suite, ...flags], dir, env);
    run(runtime, [client], dir);
  }
  console.log(
    "Installed status phrases, empty responses, overrides and both upstream suites passed",
  );
};
