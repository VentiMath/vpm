import c = require("vclack-core");
const menu = new c.SelectPrompt({
  options: [{ value: 1, label: "Button" }],
  render() {
    return this.options[this.cursor].label;
  },
});
const result: Promise<number | symbol | undefined> = menu.prompt();
const text = new c.TextPrompt({
  render() {
    return this.userInputWithCursor;
  },
  validate(v) {
    return v ? undefined : "Required";
  },
});
text.on("userInput", (value) => value.trim());
new c.ConfirmPrompt({
  active: "Yes",
  inactive: "No",
  // @ts-expect-error a character is not a confirm default
  initialValue: "y",
  render() {
    return "";
  },
});
