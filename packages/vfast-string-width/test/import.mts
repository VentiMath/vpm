import columns, { type Options } from "vfast-string-width";
const options: Options = { emojiWidth: 1.5, wideWidth: 2 };
const n: number = columns("✅", options);
// @ts-expect-error width settings are numbers
columns("item", { wideWidth: "two" });
