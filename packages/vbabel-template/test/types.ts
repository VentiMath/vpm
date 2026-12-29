import api = require("vbabel-template");
const node = api.default.expression("fn(VAL)")({ VAL: "arg" });
api.statement.ast`return ${node}`;
const ts = api.expression({ plugins: ["typescript"] });
ts("foo as T")({ T: "Name" });
// @ts-expect-error parser needs a parse method
api.createTemplate({});
