import colors = require("vsupports-color");
const useColor: boolean = !!colors.stdout;
const level: 0 | 1 | 2 | 3 = colors.stderr ? colors.stderr.level : 0;
colors.supportsColor({ isTTY: true }, { sniffFlags: false });
// @ts-expect-error a TTY flag must be boolean
colors.supportsColor({ isTTY: 1 });
