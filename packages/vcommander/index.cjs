"use strict";
const { parse } = require("node:path");
const { stripVTControlCharacters: plain } = require("node:util");
class CommanderError extends Error {
  constructor(exitCode, code, message) {
    super(message);
    this.exitCode = exitCode;
    this.code = code;
    this.name = "CommanderError";
  }
}
class InvalidArgumentError extends CommanderError {
  constructor(message) {
    super(1, "commander.invalidArgument", message);
    this.name = "InvalidArgumentError";
  }
}
class Argument {
  constructor(spec, description = "") {
    this.required = !spec.startsWith("[");
    this.variadic = spec.endsWith("...>") || spec.endsWith("...]");
    this.key = spec.replace(/^[<[]|\.*[>\]]$/g, "");
    this.description = description;
  }
  name() {
    return this.key;
  }
  toString() {
    const key = this.key + (this.variadic ? "..." : "");
    return this.required ? "<" + key + ">" : "[" + key + "]";
  }
}
class Option {
  constructor(flags, description = "") {
    this.flags = flags;
    this.description = description;
    this.hidden = false;
    this.mandatory = false;
    for (const flag of flags.split(/[ |,]+/)) {
      if (flag.startsWith("--")) this.long = flag;
      else if (flag.startsWith("-")) this.short = flag;
    }
    if (!this.long && !this.short)
      throw new TypeError("An option needs a flag");
    this.required = flags.includes("<");
    this.optional = flags.includes("[");
    this.variadic = /\.\.\.[\]>]$/.test(flags);
    this.negate = !!this.long?.startsWith("--no-");
  }
  name() {
    return (this.long ?? this.short).replace(/^-+/, "");
  }
  attributeName() {
    return this.name()
      .replace(/^no-/, "")
      .replace(/-(.)/g, (_, c) => c.toUpperCase());
  }
  default(value, description) {
    this.defaultValue = value;
    this.defaultValueDescription = description;
    return this;
  }
  choices(list) {
    this.argChoices = [...list];
    return this;
  }
  argParser(fn) {
    this.parseArg = fn;
    return this;
  }
  hideHelp(hide = true) {
    this.hidden = hide;
    return this;
  }
  makeOptionMandatory(required = true) {
    this.mandatory = required;
    return this;
  }
  isBoolean() {
    return !this.optional && !this.required && !this.negate;
  }
}
function withValue(option, parser, value) {
  if (typeof parser === "function") option.argParser(parser).default(value);
  else if (parser !== undefined) option.default(parser);
  return option;
}
const optionLike = (s) => s?.length > 1 && s[0] === "-";
const helpOption = new Option("-h, --help", "display help for command");
function describe(opt) {
  const bits = [];
  if (opt.argChoices)
    bits.push(
      "choices: " + opt.argChoices.map((v) => JSON.stringify(v)).join(", "),
    );
  if (opt.defaultValue !== undefined && !opt.negate)
    bits.push(
      "default: " +
        (opt.defaultValueDescription ?? JSON.stringify(opt.defaultValue)),
    );
  return [opt.description, bits.length ? "(" + bits.join(", ") + ")" : ""]
    .filter(Boolean)
    .join(" ");
}
function renderHelp(cmd) {
  const groups = [];
  const args = cmd.registeredArguments;
  if (args.some((a) => a.description))
    groups.push(["Arguments", args.map((a) => [a.name(), a.description])]);
  const opts = cmd.options.filter((o) => !o.hidden);
  if (!opts.some((o) => o.long === "--help")) opts.push(helpOption);
  groups.push(["Options", opts.map((o) => [o.flags, describe(o)])]);
  const children = cmd.commands
    .filter((c) => !c._hidden)
    .map((c) => [
      [
        c.name() + (c.names.length ? "|" + c.names[0] : ""),
        c.options.length ? "[options]" : "",
        ...c.registeredArguments,
      ]
        .filter(Boolean)
        .join(" "),
      c.description(),
    ]);
  if (cmd.hasHelp())
    children.push(
      cmd.helpEntry ?? ["help [command]", "display help for command"],
    );
  if (children.length) groups.push(["Commands", children]);
  const width =
    Math.max(
      ...groups.flatMap(([, rows]) =>
        rows.map(([label]) => plain(label).length),
      ),
    ) + 4;
  const indent = " ".repeat(width),
    limit = cmd.io.getOutHelpWidth?.() || 80;
  const paragraphs = [
    "Usage: " +
      [...cmd.path().map((c) => c.name()), cmd.usage()].join(" ").trim(),
    cmd.description(),
  ];
  for (const [name, rows] of groups) {
    const block = [name + ":"];
    for (const [label, value] of rows) {
      let line = "  " + label;
      if (value) {
        line += indent.slice(plain(line).length);
        let col = width;
        for (const word of value.split(" ")) {
          const length = plain(word).length;
          if (
            col > width &&
            col + length + 1 > limit - 1 &&
            limit - width >= 40
          ) {
            block.push(line);
            line = indent;
            col = width;
          }
          if (col > width) {
            line += " ";
            col++;
          }
          line += word;
          col += length;
        }
      }
      block.push(line);
    }
    paragraphs.push(block.join("\n"));
  }
  return paragraphs.filter(Boolean).join("\n\n") + "\n";
}

class Command {
  constructor(name = "") {
    this._name = name;
    this._description = "";
    this.names = [];
    this.commands = [];
    this.options = [];
    this.parent = null;
    this.registeredArguments = [];
    this._args = this.registeredArguments;
    this.args = [];
    this.rawArgs = [];
    this.processedArgs = [];
    this.values = {};
    this.sources = new Map();
    this.flags = new Map();
    this.hooks = { preAction: [], postAction: [] };
    this.extras = [];
    this.io = {
      writeOut: (s) => process.stdout.write(s),
      writeErr: (s) => process.stderr.write(s),
      getOutHelpWidth: () => process.stdout.columns,
    };
  }
  name(n) {
    if (n === undefined) return this._name;
    this._name = n;
    return this;
  }
  description(d) {
    if (d === undefined) return this._description;
    this._description = d;
    return this;
  }
  aliases(names) {
    if (names === undefined) return this.names;
    this.names = [...names];
    return this;
  }
  alias(name) {
    if (name === undefined) return this.names[0];
    this.names.push(name);
    return this;
  }
  version(
    value,
    flags = "-V, --version",
    description = "output the version number",
  ) {
    if (value === undefined) return this.versionText;
    this.versionText = value;
    this.versionFlag = new Option(flags, description);
    return this.addOption(this.versionFlag);
  }
  path() {
    const lineage = [];
    for (let c = this; c; c = c.parent) lineage.unshift(c);
    return lineage;
  }
  command(pattern, config = {}) {
    const [name, ...args] = pattern.trim().split(/\s+/);
    const c = new Command(name);
    c.parent = this;
    c._hidden = !!config.hidden;
    c.io = this.io;
    c.exitFn = this.exitFn;
    c.helpEntry = this.helpEntry;
    c.reportHelp = this.reportHelp;
    for (const spec of args) c.argument(spec);
    this.commands.push(c);
    return c;
  }
  argument(spec, description, defaultValue) {
    if (this.registeredArguments.at(-1)?.variadic)
      throw Error("A variadic argument must be last");
    const a = new Argument(spec, description);
    a.defaultValue = defaultValue;
    this.registeredArguments.push(a);
    return this;
  }
  arguments(pattern) {
    for (const spec of pattern.trim().split(/\s+/))
      if (spec) this.argument(spec);
    return this;
  }
  option(flags, description, parser, value) {
    return this.addOption(
      withValue(new Option(flags, description), parser, value),
    );
  }
  requiredOption(flags, description, parser, value) {
    return this.addOption(
      withValue(
        new Option(flags, description),
        parser,
        value,
      ).makeOptionMandatory(),
    );
  }
  addOption(o) {
    for (const flag of [o.short, o.long])
      if (flag) {
        if (this.flags.has(flag)) throw Error("Duplicate option " + flag);
        this.flags.set(flag, o);
      }
    this.options.push(o);
    const key = o.attributeName();
    if (
      o.defaultValue !== undefined ||
      (o.negate && !this.flags.has("--" + o.name().slice(3)))
    )
      this.assign(
        key,
        o.defaultValue === undefined ? true : o.defaultValue,
        "default",
      );
    return this;
  }
  assign(key, value, source) {
    Object.defineProperty(this.values, key, {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
    this.sources.set(key, source);
  }
  opts() {
    return this.values;
  }
  optsWithGlobals() {
    return Object.assign(
      {},
      ...this.path()
        .reverse()
        .map((c) => c.opts()),
    );
  }
  getOptionValueSource(key) {
    return this.sources.get(key);
  }
  action(fn) {
    this.handler = fn;
    return this;
  }
  hook(name, fn) {
    this.hooks[name].push(fn);
    return this;
  }
  exitOverride(handler) {
    this.exitFn =
      handler ??
      ((error) => {
        throw error;
      });
    return this;
  }
  configureOutput(io) {
    if (io === undefined) return this.io;
    this.io = { ...this.io, ...io };
    return this;
  }
  addHelpCommand(
    pattern = "help [command]",
    description = "display help for command",
  ) {
    this.forceHelp = true;
    this.helpEntry = pattern === false ? false : [pattern, description];
    return this;
  }
  addHelpText(position, text) {
    this.extras.push({ position, text });
    return this;
  }
  hasHelp() {
    return (
      !!this.commands.length &&
      this.helpEntry !== false &&
      (this.forceHelp || !this.handler) &&
      !this.child("help")
    );
  }
  showHelpAfterError(show = true) {
    this.reportHelp = show;
    return this;
  }
  usage(value) {
    if (value !== undefined) {
      this.customUsage = value;
      return this;
    }
    return (
      this.customUsage ??
      [
        "[options]",
        this.commands.length ? "[command]" : "",
        ...this.registeredArguments,
      ]
        .filter(Boolean)
        .join(" ")
    );
  }
  helpInformation() {
    return renderHelp(this);
  }
  outputHelp({ error = false } = {}) {
    const write = error ? this.io.writeErr : this.io.writeOut;
    const extra = (c, where) => {
      for (const part of c.extras)
        if (part.position === where) {
          const text =
            typeof part.text === "function"
              ? part.text({ command: this, error })
              : part.text;
          if (text) write(text + "\n");
        }
    };
    for (const c of this.path()) extra(c, "beforeAll");
    extra(this, "before");
    write(this.helpInformation());
    extra(this, "after");
    for (const c of this.path().reverse()) extra(c, "afterAll");
  }
  exit(status, kind, message) {
    if (this.exitFn)
      this.exitFn(new CommanderError(status, "commander." + kind, message));
    process.exit(status);
  }
  help({ error = false } = {}) {
    this.outputHelp({ error });
    this.exit(error ? 1 : 0, "help", "(outputHelp)");
  }
  fail(kind, message) {
    const full = "error: " + message;
    this.io.writeErr(full + "\n");
    if (this.reportHelp) this.outputHelp({ error: true });
    this.exit(1, kind, full);
  }
  child(name) {
    return this.commands.find(
      (c) => c._name === name || c.names.includes(name),
    );
  }
  accept(o, raw) {
    if (o === this.versionFlag) {
      this.io.writeOut(this.versionText + "\n");
      this.exit(0, "version", this.versionText);
    }
    const key = o.attributeName(),
      prev = Object.hasOwn(this.values, key) ? this.values[key] : undefined;
    const invalid = (reason) =>
      this.fail(
        "invalidArgument",
        "option '" + o.flags + "' argument '" + raw + "' is invalid. " + reason,
      );
    if (o.argChoices && raw !== undefined && !o.argChoices.includes(raw))
      invalid("Allowed choices are " + o.argChoices.join(", ") + ".");
    let value = raw ?? !o.negate;
    if (o.parseArg && raw !== undefined) {
      try {
        value = o.parseArg(raw, prev);
      } catch (e) {
        if (e.code === "commander.invalidArgument") invalid(e.message);
        throw e;
      }
    } else if (o.variadic)
      value = this.sources.get(key) === "cli" ? prev.concat(value) : [value];
    this.assign(key, value, "cli");
  }
  // Each level claims its own flags across the whole command line. Unknown
  // flags remain available to the selected child, in their original order.
  scan(tokens) {
    const remaining = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token === "--") {
        remaining.push(...tokens.slice(i));
        break;
      }
      if (!optionLike(token)) {
        remaining.push(token);
        continue;
      }
      let flag = token,
        value;
      const eq = token.indexOf("=");
      if (token.startsWith("--") && eq > 0) {
        flag = token.slice(0, eq);
        value = token.slice(eq + 1);
      }
      const combined = !token.startsWith("--") && token.length > 2;
      const opt = this.flags.get(combined ? token.slice(0, 2) : flag);
      if (!opt || (value !== undefined && !opt.required && !opt.optional)) {
        remaining.push(token);
        continue;
      }
      if (combined) {
        if (opt.required || opt.optional) value = token.slice(2);
        else {
          this.accept(opt);
          tokens[i] = "-" + token.slice(2);
          i--;
          continue;
        }
      }
      const attached = value !== undefined;
      if (
        !attached &&
        (opt.required || (opt.optional && !optionLike(tokens[i + 1])))
      ) {
        value = tokens[++i];
        if (value === undefined && opt.required)
          this.fail(
            "optionMissingArgument",
            "option '" + opt.flags + "' argument missing",
          );
      }
      this.accept(opt, value);
      if (opt.variadic && !attached)
        while (i + 1 < tokens.length && !optionLike(tokens[i + 1]))
          this.accept(opt, tokens[++i]);
    }
    return remaining;
  }
  dispatch(tokens) {
    const rest = this.scan(tokens),
      cut = rest.indexOf("--");
    const head = cut < 0 ? rest : rest.slice(0, cut);
    this.args = cut < 0 ? rest : head.concat(rest.slice(cut + 1));
    const sub = this.child(head[0]);
    if (sub) return sub.dispatch(rest.slice(1));
    if (head[0] === "help" && this.hasHelp()) {
      const target = this.child(head[1]);
      if (head[1] && !target)
        this.fail("unknownCommand", "unknown command '" + head[1] + "'");
      (target ?? this).help();
    }
    if (head.some((t) => t === "--help" || t === "-h")) {
      this.outputHelp();
      this.exit(0, "helpDisplayed", "(outputHelp)");
    }
    const path = this.path();
    for (const c of path)
      for (const o of c.options) {
        if (o.mandatory && !Object.hasOwn(c.values, o.attributeName()))
          c.fail(
            "missingMandatoryOptionValue",
            "required option '" + o.flags + "' not specified",
          );
      }
    const bad = head.find(optionLike);
    if (bad) this.fail("unknownOption", "unknown option '" + bad + "'");
    if (!this.handler && this.commands.length) {
      if (!this.args.length) this.help({ error: true });
      this.fail("unknownCommand", "unknown command '" + this.args[0] + "'");
    }
    this.processedArgs = this.registeredArguments.map((a, i) => {
      if (a.required && i >= this.args.length)
        this.fail(
          "missingArgument",
          "missing required argument '" + a.name() + "'",
        );
      return a.variadic ? this.args.slice(i) : (this.args[i] ?? a.defaultValue);
    });
    if (!this.handler) return;
    const steps = [];
    for (const c of path)
      for (const fn of c.hooks.preAction) steps.push(() => fn(c, this));
    steps.push(() => this.handler(...this.processedArgs, this.values, this));
    for (const c of path.reverse())
      for (const fn of c.hooks.postAction.toReversed())
        steps.push(() => fn(c, this));
    let result;
    for (const run of steps)
      result =
        typeof result?.then === "function"
          ? Promise.resolve(result).then(run)
          : run();
    return result;
  }
  run(argv, opts) {
    this.rawArgs = argv.slice();
    const skip = opts?.from === "user" ? 0 : opts?.from === "eval" ? 1 : 2;
    if (!this._name)
      this._name = skip === 2 && argv[1] ? parse(argv[1]).name : "program";
    return this.dispatch(argv.slice(skip));
  }
  parse(argv = process.argv, opts) {
    this.run(argv, opts);
    return this;
  }
  async parseAsync(argv = process.argv, opts) {
    await this.run(argv, opts);
    return this;
  }
}
const program = new Command();
module.exports = {
  Command,
  Option,
  Argument,
  CommanderError,
  InvalidArgumentError,
  program,
  createCommand: (name) => new Command(name),
  createOption: (flags, desc) => new Option(flags, desc),
};
