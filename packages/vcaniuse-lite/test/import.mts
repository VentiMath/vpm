import {
  agents,
  feature,
  region,
  type Agent,
  type Feature,
  type RegionalUsage,
} from "vcaniuse-lite";
import { agents as same } from "vcaniuse-lite/dist/unpacker/agents";
const entry: Agent = agents.chrome;
const share: number = same.chrome.usage_global["150"];
const stats: RegionalUsage = region("pack");
const result: Feature = feature({ A: { A: "pack" }, B: 1, C: "test" });
