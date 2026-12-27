"use strict";
const path = require("node:path"),
  os = require("node:os");
const stringWidth = require("vstring-width"),
  stripAnsi = require("vstrip-ansi"),
  sliceAnsi = require("vslice-ansi");
const wrap = require("vwrap-ansi"),
  untildify = require("vuntildify");

const CI_ENVIRONMENT_VARIABLES = [
  "CI",
  "BUILD_ID",
  "BUILD_NUMBER",
  "BITBUCKET_COMMIT",
  "CODEBUILD_BUILD_ARN",
  "GITHUB_ACTIONS",
];
const CI_ENVIRONMENT_VARIABLES_DETECTED = CI_ENVIRONMENT_VARIABLES.filter(
  (k) => process.env[k],
);
function shell() {
  try {
    const login = os.userInfo().shell;
    if (login) return login;
  } catch {
    /* An account database is optional on a build worker. */
  }
  return process.env.SHELL || process.env.ComSpec || "";
}
const TERMINAL_INFO = {
  ci: CI_ENVIRONMENT_VARIABLES_DETECTED.length > 0,
  shell: shell(),
  tty: Boolean(
    process.stdin.isTTY && process.stdout.isTTY && process.stderr.isTTY,
  ),
  windows: process.platform === "win32",
};
const columns = process.stdout.columns;
const TTY_WIDTH = columns ? Math.max(80, Math.min(120, columns)) : Infinity;
const indent = (n = 4) => " ".repeat(n);

function wordWrap(
  msg,
  { width = TTY_WIDTH, indentation = 0, append = "" } = {},
) {
  const available = Math.max(1, width - indentation - stringWidth(append));
  const lines = wrap(msg, available);
  if (!indentation && !append) return lines;
  return lines.split("\n").join(append + "\n" + indent(indentation));
}

function expandPath(p) {
  return path.resolve(untildify(p));
}
function descendant(relative) {
  return (
    !path.isAbsolute(relative) &&
    relative !== ".." &&
    !relative.startsWith(".." + path.sep)
  );
}
function prettyPath(p) {
  const absolute = expandPath(p);
  const cwd = process.cwd();
  if (absolute === cwd) return ".";
  // Capacitor normally supplies an absolute build directory below cwd.
  // Test the separator too so "project2" is never a child of "project".
  if (absolute.startsWith(cwd) && absolute[cwd.length] === path.sep)
    return "." + absolute.slice(cwd.length);
  const rel = path.relative(cwd, absolute);
  if (!rel) return ".";
  if (descendant(rel)) return "." + path.sep + rel;
  // Keep nearby paths relative like the CLI. Use a real directory
  // boundary for both roots, even for names sharing a long prefix.
  const levels = absolute.split(path.sep).length - cwd.split(path.sep).length;
  if (levels >= -1 && levels <= 3 && !path.isAbsolute(rel)) return rel;
  const home = path.relative(os.homedir(), absolute);
  if (!home) return "~";
  return descendant(home) ? "~" + path.sep + home : absolute;
}

function paddingTarget(largest, optimal) {
  return largest <= optimal ? optimal : largest + 1;
}
function generateFillSpaceStringList(
  list,
  optimalLength = 2,
  fillCharacter = " ",
) {
  let largest = 0;
  const widths = list.map((value) => {
    const size = stringWidth(value);
    largest = Math.max(largest, size);
    return size;
  });
  const target = paddingTarget(largest, optimalLength);
  return widths.map((n) => fillCharacter.repeat(target - n));
}
function columnar(rows, { headers, hsep = "-", vsep = "|" } = {}) {
  if (!rows.length) return "";
  const labels = headers?.length ? headers : undefined;
  const count = (labels ?? rows[0]).length;
  if (!count) return "";
  const cells = labels ? [labels, ...rows] : rows;
  const sizes = Array(count).fill(0);
  const widths = cells.map((row) => {
    const line = [];
    for (let c = 0; c < count; c++) {
      const width = stringWidth(row[c] ?? "");
      line.push(width);
      if (width > sizes[c]) sizes[c] = width;
    }
    return line;
  });
  const joiner = vsep ? vsep + " " : "";
  const last = count - 1;
  let total = sizes[last] + last * stringWidth(joiner);
  for (let i = 0; i < last; i++) {
    sizes[i] = paddingTarget(sizes[i], 2);
    total += sizes[i];
  }
  const result = [];
  for (let n = 0; n < cells.length; n++) {
    const row = cells[n];
    let line = "";
    for (let c = 0; c < last; c++)
      line += (row[c] ?? "") + indent(sizes[c] - widths[n][c]) + joiner;
    result.push(line + (row[last] ?? ""));
    if (!n && labels && hsep) result.push(hsep.repeat(total));
  }
  return result.join("\n");
}

const control = "\x1b[";
class EscapeCode {
  static cursorLeft() {
    return control + "G";
  }
  static cursorUp(n = 1) {
    return control + n + "A";
  }
  static cursorDown(n = 1) {
    return control + n + "B";
  }
  static cursorForward(n = 1) {
    return control + n + "C";
  }
  static cursorBackward(n = 1) {
    return control + n + "D";
  }
  static cursorHide() {
    return control + "?25l";
  }
  static cursorShow() {
    return control + "?25h";
  }
  static eraseLine() {
    return control + "2K";
  }
  static eraseLines(count) {
    const line = EscapeCode.eraseLine();
    return (
      (count > 0
        ? (line + EscapeCode.cursorUp()).repeat(count - 1) + line
        : "") + EscapeCode.cursorLeft()
    );
  }
  static eraseUp() {
    return control + "1J";
  }
  static eraseDown() {
    return control + "J";
  }
  static eraseScreen() {
    return control + "2J";
  }
}
let restore;
class Cursor {
  static stream = process.stderr;
  static hide() {
    const stream = Cursor.stream;
    if (!stream.isTTY) return;
    if (!restore)
      restore = require("vsignal-exit").onExit(() => {
        stream.write(EscapeCode.cursorShow());
      });
    stream.write(EscapeCode.cursorHide());
  }
  static show() {
    if (restore) {
      restore();
      restore = undefined;
    }
    if (Cursor.stream.isTTY) Cursor.stream.write(EscapeCode.cursorShow());
  }
  static toggle() {
    if (restore) Cursor.show();
    else Cursor.hide();
  }
}
module.exports = {
  CI_ENVIRONMENT_VARIABLES,
  CI_ENVIRONMENT_VARIABLES_DETECTED,
  TERMINAL_INFO,
  TTY_WIDTH,
  indent,
  prettyPath,
  expandPath,
  generateFillSpaceStringList,
  columnar,
  wordWrap,
  stripAnsi,
  stringWidth,
  sliceAnsi,
  EscapeCode,
  Cursor,
};
