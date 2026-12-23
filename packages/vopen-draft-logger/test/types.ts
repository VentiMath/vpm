import log = require("vopen-draft-logger");
const trace = new log.Logger("fetch").extend("users");
trace.info("request %s", "/list")("done");
const item: log.LogEntry = {
  timestamp: new Date(),
  level: "warning",
  message: 12,
};
trace.only(() => trace[item.level](item.message));
// @ts-expect-error level names are closed
const level: log.LogLevel = "verbose";
