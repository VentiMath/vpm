import p = require("vclack-prompts");
async function setup() {
  const chosen = await p.select({
    message: "Start?",
    options: [{ value: 1, label: "Start", hint: "Home" }],
  });
  if (p.isCancel(chosen)) return;
  const index: number = chosen;
  const value = await p.text({
    message: "Directory",
    validate: (v) => (v?.trim() ? undefined : "Required"),
  });
  if (!p.isCancel(value)) p.log.info(value);
  const ok: boolean | symbol = await p.confirm({
    message: "Write?",
    initialValue: false,
  });
  const s = p.spinner();
  s.start();
  s.stop("Finished");
  // @ts-expect-error every option needs a value
  p.select({ message: "Example", options: [{ label: "Name" }] });
}
