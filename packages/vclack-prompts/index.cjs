"use strict";
const { styleText } = require("node:util");
const {
  SelectPrompt,
  TextPrompt,
  ConfirmPrompt,
  settings,
  isCancel,
  updateSettings,
  getColumns,
  getRows,
  wrapTextWithPrefix,
} = require("vclack-core");
const { wrapAnsi } = require("vfast-wrap-ansi");
const width = require("vfast-string-width");
const { cursor, erase } = require("vsisteransi");

const guide = (opts) => opts.withGuide ?? settings.withGuide;
const sink = (opts) => opts.output ?? process.stdout;
function paint(out, color, value) {
  return out.isTTY && out.getColorDepth?.() > 1 && !process.env.NO_COLOR
    ? styleText(color, value, { validateStream: false })
    : value;
}
const markers = {
  initial: ["cyan", "◆"],
  active: ["cyan", "◆"],
  error: ["yellow", "▲"],
  submit: ["green", "◇"],
  cancel: ["red", "■"],
};
const label = (option) => String(option.label ?? option.value);
const circle = (on) => (on ? "● " : "○ ");

function menuRows(opts, prompt, out, prefix) {
  const items = prompt.options,
    n = items.length,
    i = prompt.cursor;
  const page = Math.max(1, Math.min(n, opts.maxItems ?? n, getRows(out) - 5));
  const start = Math.min(n - page, Math.max(0, i - Math.floor(page / 2)));
  const lines = [];
  if (start > 0) lines.push(prefix + "…");
  for (let j = start; j < start + page; j++) {
    const option = items[j],
      selected = j === i;
    const hint = selected && option.hint ? " (" + option.hint + ")" : "";
    const bullet = option.disabled
      ? "─ "
      : selected
        ? paint(out, "green", circle(true))
        : circle(false);
    lines.push(wrapTextWithPrefix(out, bullet + label(option) + hint, prefix));
  }
  if (start + page < n) lines.push(prefix + "…");
  lines.push(prefix + "↑/↓ to navigate • Enter: confirm");
  return lines.join("\n");
}
function question(opts, kind) {
  const out = sink(opts),
    guided = guide(opts),
    prefix = guided ? "│  " : "";
  const active = opts.active ?? "Yes",
    inactive = opts.inactive ?? "No";
  const common = {
    ...opts,
    output: out,
    render() {
      const [color, mark] = markers[this.state],
        title = paint(out, color, mark) + "  ";
      const message =
        kind === "text"
          ? title + opts.message
          : wrapTextWithPrefix(out, opts.message, "│  ", title);
      const head = (guided ? "│\n" : "") + message + "\n";
      const choice =
        kind === "select"
          ? label(this.options[this.cursor])
          : kind === "confirm"
            ? this.value
              ? active
              : inactive
            : (this.value ?? "");
      if (this.state === "submit" || this.state === "cancel") {
        const result = choice ? prefix + choice : prefix.trimEnd();
        return (
          head +
          result +
          (this.state === "cancel" && guided && kind !== "text" ? "\n│" : "")
        );
      }
      let body;
      if (kind === "select") body = menuRows(opts, this, out, prefix);
      else if (kind === "confirm")
        body =
          prefix +
          circle(this.value) +
          active +
          " / " +
          circle(!this.value) +
          inactive;
      else
        body =
          prefix +
          (this.userInput ? this.userInputWithCursor : opts.placeholder || "_");
      const footer =
        this.state === "error"
          ? (guided ? "└  " : "") + this.error
          : guided
            ? "└"
            : "";
      return (
        head +
        body +
        "\n" +
        (guided || footer || kind !== "select" ? footer + "\n" : "")
      );
    },
  };
  if (kind === "select") return new SelectPrompt(common).prompt();
  if (kind === "confirm")
    return new ConfirmPrompt({
      ...common,
      initialValue: opts.initialValue ?? true,
      active,
      inactive,
    }).prompt();
  return new TextPrompt(common).prompt();
}
const select = (opts) => question(opts, "select"),
  confirm = (opts) => question(opts, "confirm"),
  text = (opts) => question(opts, "text");
function intro(title = "", opts = {}) {
  const out = sink(opts);
  out.write((guide(opts) ? paint(out, "gray", "┌") + "  " : "") + title + "\n");
}
function end(text, opts, cancelled) {
  const out = sink(opts),
    prefix = guide(opts)
      ? (cancelled ? "" : "│\n") +
        paint(out, cancelled ? "red" : "gray", "└") +
        "  "
      : "";
  out.write(prefix + text + "\n\n");
}
const outro = (title = "", opts = {}) => end(title, opts, false);
const cancel = (title = settings.messages.cancel, opts = {}) =>
  end(title, opts, true);
function message(value, opts = {}, symbol = "│", color = "gray") {
  const out = sink(opts),
    guided = guide(opts);
  const lines = Array.isArray(value) ? value.join("\n") : value;
  const prefix = guided ? paint(out, color, opts.symbol ?? symbol) + "  " : "";
  const gap = (guided ? "│\n" : "\n").repeat(opts.spacing ?? 1);
  out.write(
    gap +
      prefix +
      lines.replaceAll(
        "\n",
        guided ? "\n" + (opts.secondarySymbol ?? "│") + "  " : "\n",
      ) +
      "\n",
  );
}
const printer = (mark, color) => (value, opts) =>
  message(value, opts, mark, color);
const warn = printer("▲", "yellow");
const log = {
  message,
  info: printer("●", "blue"),
  step: printer("◇", "green"),
  success: printer("◆", "green"),
  warn,
  warning: warn,
  error: printer("■", "red"),
};
function note(message = "", title = "", opts = {}) {
  const out = sink(opts);
  // Reserve a border and two spaces on either side, including on wrapped lines.
  const available = Math.max(1, getColumns(out) - 6);
  const lines = wrapAnsi(message, available, { hard: true, trim: false }).split(
    "\n",
  );
  let span = width(title);
  const sizes = lines.map((line) => {
    const cells = width(line);
    span = Math.max(span, cells);
    return cells;
  });
  const border = "│" + " ".repeat(span + 4) + "│\n";
  let result =
    (guide(opts) ? "│\n" : "") +
    paint(out, "green", "◇") +
    "  " +
    title +
    " " +
    "─".repeat(1 + span - width(title)) +
    "╮\n" +
    border;
  for (let i = 0; i < lines.length; i++)
    result += "│  " + lines[i] + " ".repeat(span - sizes[i] + 2) + "│\n";
  out.write(
    result + border + (guide(opts) ? "├" : "╰") + "─".repeat(span + 4) + "╯\n",
  );
}

function spinner(opts = {}) {
  const out = sink(opts),
    { signal } = opts;
  const frames = opts.frames?.length
    ? opts.frames
    : ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let running = false,
    cancelled = false,
    timer,
    shown = false,
    label = "",
    index = 0;
  function stop(state, msg) {
    if (!running) return;
    running = false;
    clearInterval(timer);
    signal?.removeEventListener("abort", abort);
    try {
      if (shown) out.write(cursor.left + erase.line);
      if (state) {
        const [color, mark] = markers[state];
        out.write(paint(out, color, mark) + "  " + (msg ?? label) + "\n");
      }
    } finally {
      if (out.isTTY) out.write(cursor.show);
    }
  }
  function abort(msg) {
    if (!running) return;
    cancelled = true;
    stop(
      "cancel",
      typeof msg === "string"
        ? msg
        : (opts.cancelMessage ?? settings.messages.cancel),
    );
    opts.onCancel?.();
  }
  function tick() {
    const frame = frames[index++ % frames.length];
    const line =
      (opts.styleFrame ? opts.styleFrame(frame) : paint(out, "cyan", frame)) +
      "  " +
      label;
    const visible = wrapAnsi(line, Math.max(1, getColumns(out) - 1), {
      hard: true,
      trim: false,
    }).split("\n", 1)[0];
    shown = true;
    out.write(cursor.left + erase.line + visible);
  }
  return {
    start(msg = "") {
      label = msg;
      if (running) return;
      running = true;
      cancelled = false;
      shown = false;
      index = 0;
      if (out.isTTY) out.write(cursor.hide);
      if (guide(opts)) out.write("│\n");
      if (signal?.aborted) return abort();
      signal?.addEventListener("abort", abort, { once: true });
      if (out.isTTY) {
        timer = setInterval(tick, opts.delay ?? 80);
        timer.unref?.();
      }
    },
    message(msg = "") {
      label = msg;
    },
    stop(msg) {
      stop("submit", msg);
    },
    cancel: abort,
    error(msg = opts.errorMessage ?? settings.messages.error) {
      stop("error", msg);
    },
    clear() {
      stop();
    },
    get isCancelled() {
      return cancelled;
    },
  };
}
module.exports = {
  select,
  confirm,
  text,
  isCancel,
  settings,
  updateSettings,
  intro,
  outro,
  cancel,
  note,
  log,
  spinner,
};
