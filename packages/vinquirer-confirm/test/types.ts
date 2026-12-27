import api = require("vinquirer-confirm");
const prompt: Promise<boolean> = api.default({
  message: "Save?",
  theme: { prefix: "?" },
  default: false,
});
void prompt;
// @ts-expect-error the default is a boolean
api.default({ message: "?", default: "no" });
// @ts-expect-error an input stream is required here
api.default({ message: "?" }, { input: "no" });
