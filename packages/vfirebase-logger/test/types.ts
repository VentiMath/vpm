import {
  Logger,
  LogLevel,
  setLogLevel,
  setUserLogHandler,
  type LogLevelString,
  type LogOptions,
  type LogCallback,
  type LogHandler,
} from "vfirebase-logger";
const client = new Logger("test");
const receive: LogHandler = (sender, level, ...args) => {
  if (sender === client && level === LogLevel.WARN) args.slice(1);
};
const watch: LogCallback = ({ level, message, args, type }) => {
  const severity: LogLevelString = level;
  [message, type, severity].join();
  args.at(0);
};
const options: LogOptions = { level: "verbose" };
client.logHandler = receive;
client.userLogHandler = null;
client.logLevel = LogLevel.INFO;
client.setLogLevel("debug");
client.log({ x: 1 }, false);
setUserLogHandler(watch, options);
setLogLevel(LogLevel.SILENT);
setUserLogHandler(null);
// @ts-expect-error level names are lower case
client.setLogLevel("DEBUG");
// @ts-expect-error numeric levels only on the property
client.logLevel = "warn";
// @ts-expect-error handler is required
client.logHandler = null;
