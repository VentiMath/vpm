import { TextPrompt, isCancel, wrapTextWithPrefix } from "vclack-core";
const t = new TextPrompt({
  render() {
    return wrapTextWithPrefix(undefined, this.userInput, "| ");
  },
});
const value = await t.prompt();
if (!isCancel(value)) value?.trim();
