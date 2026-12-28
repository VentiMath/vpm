import ask = require("vprompts");
const ios = { id: "1" };
ask
  .prompt(
    {
      type: "select",
      name: "target",
      message: "Choose",
      choices: [{ title: "iOS", value: ios }],
    },
    { onCancel: () => false },
  )
  .then((result) => result.target);
ask([
  { type: "confirm", name: "overwrite", message: "Proceed?", initial: true },
  { type: "text", name: "app", message: "Name" },
]);
// @ts-expect-error selection requires choices
ask({ type: "select", name: "target", message: "Choose" });
// @ts-expect-error confirm uses a boolean
ask({ type: "confirm", name: "run", message: "?", initial: "yes" });
