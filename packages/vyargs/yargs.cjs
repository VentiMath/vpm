"use strict";
const parse = require("vyargs-parser");
const path = require("node:path");
const shortage = "Not enough non-option arguments: got %s, need at least %s";
const cache = new Map();
function messages(locale) {
  const all = require("./messages.json");
  const tag = (
    locale ||
    process.env.LC_ALL ||
    process.env.LC_MESSAGES ||
    process.env.LANG ||
    "en"
  )
    .split(/[.@]/, 1)[0]
    .replace("-", "_");
  const base = tag.split("_", 1)[0];
  const key = Object.hasOwn(all, tag)
    ? tag
    : Object.hasOwn(all, base)
      ? base
      : "en";
  if (!cache.has(key)) {
    const lang = require("vy18n")({ directory: __dirname, locale: key });
    lang.updateLocale(all[key]);
    cache.set(key, lang);
  }
  return cache.get(key);
}
function versionAt(cwd) {
  const manifest = require("vescalade/sync")(
    cwd,
    (_, names) => names.includes("package.json") && "package.json",
  );
  if (manifest)
    return (
      JSON.parse(require("node:fs").readFileSync(manifest, "utf8")).version ??
      "unknown"
    );
  return "unknown";
}
function help(state, active) {
  const { name, width, options, examples } = state;
  const { __ } = messages(state.language);
  const layout = require("vcliui")({ width, wrap: true });
  const padding = [0, 2, 0, 2];
  function section(title, rows) {
    if (!rows.length) return;
    layout.div();
    layout.div(__(title));
    const labelWidth =
      4 +
      Math.min(
        Math.floor(width / 2),
        Math.max(...rows.map((row) => row[0].length)),
      );
    for (const [text, description, type] of rows) {
      layout.span({ text, padding, width: labelWidth }, description);
      if (type)
        layout.div({
          text: "[" + __(type) + "]",
          padding: [0, 0, 0, 2],
          align: "right",
        });
    }
  }
  if (active) {
    layout.div({ text: name + " " + active.id });
    layout.div({ text: active.description, padding: [1, 0, 0, 0] });
  } else {
    if (state.usageText)
      layout.div({ text: state.usageText.replaceAll("$0", () => name) });
    if (state.commands.size) {
      section(
        "Commands:",
        Array.from(state.commands.values(), (c) => [
          name + " " + c.id,
          { text: c.description },
        ]),
      );
      layout.div();
    }
  }
  const positionals = [],
    flags = [];
  for (const [key, spec] of options) {
    const label = spec.positional ? key : "--" + key;
    const desc = spec.builtin
      ? __(spec.description)
      : spec.description || spec.describe || "";
    (spec.positional ? positionals : flags).push([label, desc, spec.type]);
  }
  section("Positionals:", positionals);
  section("Options:", flags);
  if (examples.length) {
    layout.div();
    layout.div(__("Examples:"));
    for (const example of examples)
      layout.div({ text: example.replaceAll("$0", () => name), padding });
  }
  return layout.toString().trimEnd();
}

function read(tokens, options) {
  const schema = {
    boolean: [],
    string: [],
    normalize: [],
    key: Object.create(null),
    configuration: { "parse-positional-numbers": false, "populate--": true },
  };
  for (const [key, spec] of options) {
    schema.key[key] = true;
    schema[spec.type].push(key);
    if (spec.normalize) schema.normalize.push(key);
  }
  return parse(tokens, schema);
}

function define(scope, key, spec, positional) {
  if (spec.type !== "boolean" && spec.type !== "string")
    throw new TypeError("Expected a boolean or string option");
  if (spec.demandOption)
    throw new TypeError("Required options are unsupported");
  scope.options.set(key, { ...spec, positional });
}
class CommandLine {
  constructor(tokens, cwd) {
    this.tokens = tokens;
    this.cwd = cwd;
    this.name = path.basename(process.argv[1] || "");
    this.width = Math.min(80, process.stdout.columns || 80);
    this.language = undefined;
    this.options = new Map();
    this.commands = new Map();
    this.examples = [];
    this.minimum = 0;
    this.reportExit = true;
    this.help();
    this.version();
  }
  scriptName(value) {
    this.name = value;
    return this;
  }
  usage(value) {
    this.usageText = value;
    return this;
  }
  wrap(value) {
    this.width = value;
    return this;
  }
  locale(value) {
    this.language = value;
    return this;
  }
  exitProcess(value) {
    this.reportExit = value;
    return this;
  }
  demandCommand(min = 1) {
    this.minimum = min;
    return this;
  }
  example(text) {
    this.examples.push(text);
    return this;
  }
  version(value) {
    this.options.delete("version");
    this.versionText = value;
    if (value !== false)
      this.options.set("version", {
        builtin: true,
        type: "boolean",
        description: "Show version number",
      });
    return this;
  }
  help(enabled = true) {
    this.options.delete("help");
    if (enabled)
      this.options.set("help", {
        builtin: true,
        type: "boolean",
        description: "Show help",
      });
    return this;
  }
  positional(key, spec) {
    define(this, key, spec, true);
    return this;
  }
  option(key, spec) {
    define(this, key, spec, false);
    return this;
  }
  command(id, description, build, handle) {
    if (!/^[\w-]+$/.test(id))
      throw new TypeError("Expected a literal command name");
    this.commands.set(id, { id, description, build, handle });
    return this;
  }
  get argv() {
    return this.parse();
  }
  parse(tokens = this.tokens, done) {
    // Discover the command before its local flags are typed. The child receives
    // its own builder state even for recursive or asynchronous invocations.
    let args = read(tokens, this.options);
    const active = this.commands.get(args._[0]);
    let scope = this;
    if (active) {
      scope = Object.assign(Object.create(CommandLine.prototype), this, {
        commands: new Map(),
        options: new Map(this.options),
        examples: [...this.examples],
      });
      active.build(scope);
      args = read(tokens, scope.options);
    }
    const helpWord = scope.options.has("help") && args._.at(-1) === "help";
    if (helpWord) args._.pop();
    if (args["--"]) {
      args._ = args._.concat(args["--"]);
      delete args["--"];
    }
    args._ = args._.map((value) =>
      parse.looksLikeNumber(value) &&
      Number.isSafeInteger(Math.trunc(Number(value)))
        ? Number(value)
        : value,
    );
    args.$0 = this.name;
    function complete(error, output = "") {
      if (done) done(error, args, output);
      else if (output) (error ? console.error : console.log)(output);
      return args;
    }
    if (helpWord || (args.help && scope.options.has("help")))
      return complete(null, help(scope, active));
    if (args.version && scope.options.has("version"))
      return complete(null, scope.versionText ?? versionAt(scope.cwd));
    if (args._.length < this.minimum) {
      const reason = messages(this.language).__n(
        shortage,
        shortage,
        args._.length,
        args._.length,
        this.minimum,
      );
      if (!done && this.reportExit) process.exitCode = 1;
      return complete(new Error(reason), help(scope, active) + "\n\n" + reason);
    }
    const result = active?.handle(args);
    if (result && typeof result.then === "function")
      return Promise.resolve(result).then(() => complete(null));
    return complete(null);
  }
}
module.exports = function yargs(tokens = [], cwd = process.cwd()) {
  return new CommandLine(tokens, cwd);
};
