"use strict";
const has = require("vhas-flag");
function flags(argv) {
  const any = (...names) => names.some((n) => has(n, argv));
  const off = any("no-color", "no-colors", "color=false", "color=never");
  const on = any("color", "colors", "color=true", "color=always");
  const rgb = any("color=16m", "color=truecolor", "color=full");
  return {
    force: off ? 0 : on ? 1 : undefined,
    depth: rgb ? 3 : has("color=256", argv) ? 2 : 0,
  };
}
function override(value, otherwise) {
  if (value === undefined) return otherwise;
  if (value === "" || value === "true") return 1;
  if (value === "false") return 0;
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? undefined : Math.max(0, Math.min(3, n));
}
const ciNames = [
  "GITHUB_ACTIONS",
  "TRAVIS",
  "CIRCLECI",
  "APPVEYOR",
  "GITLAB_CI",
  "BUILDKITE",
  "DRONE",
];
function depth(tty, env, opts, windows) {
  const forced = override(env.FORCE_COLOR, opts?.force);
  if (forced === 0) return 0;
  if (opts?.depth) return opts.depth;
  if (!tty && forced === undefined) return 0;
  const fallback = forced ?? 0;
  const term = env.TERM;
  if (term === "dumb") return fallback;
  if (windows) return windows;
  if (env.CI !== undefined) {
    const known =
      env.CI_NAME === "codeship" ||
      ciNames.some((key) => env[key] !== undefined);
    return known ? 1 : fallback;
  }
  if (env.TEAMCITY_VERSION !== undefined) {
    const [major, minor] = env.TEAMCITY_VERSION.split(".").map(Number);
    return major >= 10 ||
      (major === 9 && minor >= 1 && env.TEAMCITY_VERSION.split(".").length >= 3)
      ? 1
      : 0;
  }
  if (env.COLORTERM === "truecolor") return 3;
  if (env.TERM_PROGRAM === "Apple_Terminal") return 2;
  if (env.TERM_PROGRAM === "iTerm.app")
    return Number.parseInt(env.TERM_PROGRAM_VERSION, 10) >= 3 ? 3 : 2;
  if (term) {
    if (/-256(?:color)?$/i.test(term)) return 2;
    if (
      /^(?:xterm|screen|vt100|vt220|rxvt)|ansi|color|cygwin|linux/i.test(term)
    )
      return 1;
  }
  return env.COLORTERM === undefined ? fallback : 1;
}
module.exports = { flags, depth };
