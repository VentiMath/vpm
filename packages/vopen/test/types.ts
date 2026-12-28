import open = require("vopen");
const opts: open.Options = {
  app: { name: "/Applications/Android Studio.app" },
  wait: false,
};
const launched: Promise<open.LaunchedProcess> = open("/work/android", opts);
// @ts-expect-error app names use a descriptor
open("/work/android", { app: "Studio" });
// @ts-expect-error a target is required
open();
