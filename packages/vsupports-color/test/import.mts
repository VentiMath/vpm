import colors, {
  stdout,
  stderr,
  supportsColor,
  type Capability,
} from "vsupports-color";
const stream: Capability = supportsColor({ isTTY: true });
if (stdout) stdout.has256;
if (stderr) stderr.has16m;
colors.supportsColor();
