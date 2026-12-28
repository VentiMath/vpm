import {
  StreamOutputStrategy,
  LOGGER_LEVELS,
  createDefaultLogger,
  wordWrap,
} from "vionic-cli-framework-output";
const output = new StreamOutputStrategy({
  stream: {
    write(text) {
      return text.length > 0;
    },
  },
});
const logger = createDefaultLogger({
  output,
  formatterOptions: {
    titleize: false,
    tags: new Map([[LOGGER_LEVELS.INFO, "[info]"]]),
  },
});
logger.info("build");
logger.log({
  msg: wordWrap("name", { indentation: 4 }),
  logger,
  format: false,
});
const chain = output.createTaskChain();
chain.next("android").once("end", ({ success }) => {
  if (!success) logger.error("failed");
});
chain.end();
// @ts-expect-error titles must be strings
chain.next(5);
