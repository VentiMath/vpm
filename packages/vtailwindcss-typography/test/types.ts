import typography = require("vtailwindcss-typography");
typography.handler({
  theme: (key) => (key === "colors.gray" ? { 700: "#335" } : undefined),
  addComponents(rules) {
    const color: unknown = rules[".prose"].color;
    void color;
  },
});
// @ts-expect-error A host must be able to register component classes.
typography.handler({ theme: () => undefined });
