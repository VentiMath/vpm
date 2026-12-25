"use strict";

const { platform, env } = require("node:process");

// The Linux virtual console needs the limited glyph set even on Unix.
// On Windows choose Unicode only with evidence from the terminal host.
function supportsGlyphs() {
  if (platform !== "win32") return env.TERM !== "linux";
  return Boolean(
    env.WT_SESSION ||
      env.TERMINUS_SUBLIME ||
      env.ConEmuTask === "{cmd::Cmder}" ||
      env.TERM_PROGRAM === "vscode" ||
      env.TERM_PROGRAM === "Terminus-Sublime" ||
      env.TERM === "xterm-256color" ||
      env.TERM === "alacritty" ||
      env.TERMINAL_EMULATOR === "JetBrains-JediTerm",
  );
}

const common = {
  line: "─",
  questionMarkPrefix: "(?)",
  pointerSmall: "›",
  bullet: "●",
  ellipsis: "…",
  arrowUp: "↑",
  arrowDown: "↓",
  arrowLeft: "←",
  arrowRight: "→",
};
const mainSymbols = Object.freeze({
  ...common,
  tick: "✔",
  cross: "✘",
  info: "ℹ",
  warning: "⚠",
  pointer: "❯",
  radioOn: "◉",
  radioOff: "◯",
  checkboxOn: "☒",
  checkboxOff: "☐",
});
const fallbackSymbols = Object.freeze({
  ...common,
  tick: "√",
  cross: "×",
  info: "i",
  warning: "‼",
  pointer: ">",
  radioOn: "(*)",
  radioOff: "( )",
  checkboxOn: "[×]",
  checkboxOff: "[ ]",
});
const figures = supportsGlyphs() ? mainSymbols : fallbackSymbols;

// Inquirer reads properties directly. Build the text converter only if requested.
let substitutions;
function replaceSymbols(
  text,
  { useFallback = figures === fallbackSymbols } = {},
) {
  if (!useFallback) return text;
  if (!substitutions) {
    substitutions = new Map();
    for (const name of Object.keys(mainSymbols)) {
      if (mainSymbols[name] !== fallbackSymbols[name])
        substitutions.set(mainSymbols[name], fallbackSymbols[name]);
    }
  }
  return text.replace(/[✔✘ℹ⚠❯◉◯☒☐]/gu, (glyph) => substitutions.get(glyph));
}

Object.defineProperty(exports, "__esModule", { value: true });
exports.default = figures;
exports.mainSymbols = mainSymbols;
exports.fallbackSymbols = fallbackSymbols;
exports.replaceSymbols = replaceSymbols;
