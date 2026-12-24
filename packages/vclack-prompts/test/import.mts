import { intro, outro, log, select, isCancel, spinner } from "vclack-prompts";
intro("Setup");
const result = await select({
  message: "Start",
  options: [{ label: "Welcome", value: "welcome" }],
});
if (!isCancel(result)) log.success(result);
const s = spinner({ frames: [".", ".."] });
s.start();
s.stop("Complete");
outro();
