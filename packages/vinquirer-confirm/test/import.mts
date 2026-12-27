import confirm, { type ConfirmConfig } from "vinquirer-confirm";
const configuration: ConfirmConfig = {
  message: "Save this path?",
  theme: {
    prefix: { done: "!" },
    style: { message: (s, status) => s + status },
  },
  transformer: (answer) => (answer ? "keep" : "skip"),
};
const pending = confirm(configuration, { clearPromptOnDone: true });
const answer: Promise<boolean> = pending;
pending.cancel();
void answer;
// @ts-expect-error require a prompt
confirm({ default: true });
// @ts-expect-error return text from the formatter
confirm({ message: "?", transformer: (answer) => answer });
