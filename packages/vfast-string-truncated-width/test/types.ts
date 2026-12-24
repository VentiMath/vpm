import width = require("vfast-string-truncated-width");
const settings: width.WidthOptions = { wideWidth: 2, emojiWidth: 1 };
const result: width.Result = width("Prompt", { limit: 4 }, settings);
// @ts-expect-error width limit is measured in numeric columns
width("Test", { limit: "2" });
