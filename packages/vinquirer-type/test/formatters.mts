import confirm from "@inquirer/confirm";
confirm({ message: "Save?", theme: { style: { answer: "Yes" } } });
confirm({
  message: "Save?",
  theme: { style: { answer: (value: number) => String(value) } },
});
confirm({ message: "Save?", theme: { style: { message: () => false } } });
