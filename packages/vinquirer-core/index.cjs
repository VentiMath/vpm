"use strict";
const readline = require("node:readline");
const MuteStream = require("vmute-stream");
const { onExit } = require("vsignal-exit");
const Screen = require("./screen.cjs");
const { makeTheme, Separator } = require("./theme.cjs");
const { render, effects, ...hooks } = require("./hooks.cjs");

class AbortPromptError extends Error {
  name = "AbortPromptError";
  constructor(options) {
    super("Prompt was aborted", options);
  }
}
class CancelPromptError extends Error {
  name = "CancelPromptError";
  constructor() {
    super("Prompt was canceled");
  }
}
class ExitPromptError extends Error {
  name = "ExitPromptError";
}
class ValidationError extends Error {
  name = "ValidationError";
}

function createPrompt(view) {
  return function ask(config, context = {}) {
    const {
      input = process.stdin,
      output = process.stdout,
      signal,
      clearPromptOnDone = false,
    } = context;
    const { promise, resolve, reject } = Promise.withResolvers();
    const state = { cells: [], keys: [], closed: false, invalidate };
    let rl, gate, screen, unregister;
    let busy = false,
      dirty = true,
      answered = false,
      answer;
    const raw = input.isRaw;
    const abort = () => fail(new AbortPromptError({ cause: signal?.reason }));
    const interrupt = () =>
      fail(new ExitPromptError("User force closed the prompt with SIGINT"));
    const disconnected = () =>
      fail(new ExitPromptError("Prompt input closed before an answer"));
    const resize = () => invalidate();
    promise.cancel = () => fail(new CancelPromptError());

    function finish(success, value) {
      if (state.closed) return;
      state.closed = true;
      // Complete all cleanup even if a stream or user effect throws.
      function attempt(fn) {
        try {
          fn();
        } catch (error) {
          if (success) {
            success = false;
            value = error;
          }
        }
      }
      attempt(() => signal?.removeEventListener("abort", abort));
      attempt(() => unregister?.());
      input.removeListener("keypress", key);
      output.removeListener("resize", resize);
      for (const cell of state.cells) if (cell.cleanup) attempt(cell.cleanup);
      if (screen) attempt(() => screen.finish(clearPromptOnDone));
      if (rl) {
        rl.removeListener("SIGINT", interrupt);
        rl.removeListener("close", disconnected);
        attempt(() => rl.close());
        if (raw === true && !input.isRaw)
          attempt(() => input.setRawMode?.(true));
      }
      if (gate) attempt(() => gate.end());
      input.removeListener("error", fail);
      output.removeListener("error", fail);
      if (success) resolve(value);
      else reject(value);
    }
    function fail(error) {
      finish(false, error);
    }
    function done(value) {
      if (answered || state.closed) return;
      answered = true;
      answer = value;
      if (!busy) flush();
    }
    function invalidate() {
      dirty = true;
      if (!busy) flush();
    }
    // A single key can change several hooks. Draw just the resulting state
    // before committing the answer, even when done() precedes the setters.
    function flush() {
      if (state.closed) return;
      busy = true;
      try {
        let passes = 0;
        while (dirty && !state.closed) {
          if (++passes > 50) throw new hooks.HookError("Prompt did not settle");
          dirty = false;
          const frame = render(state, view, config, done);
          if (state.closed) break;
          screen.draw(frame);
          effects(state, rl);
        }
        if (answered) finish(true, answer);
      } catch (error) {
        fail(error);
      } finally {
        busy = false;
      }
    }
    function key(text, event) {
      if (state.closed) return;
      busy = true;
      try {
        // A dumb terminal can append the erase byte as ordinary input.
        // Leave normal readline edits untouched, including mid-line deletes.
        if (
          event?.name === "backspace" &&
          rl.cursor === rl.line.length &&
          /[\b\x7f]$/.test(rl.line)
        ) {
          const edited = Array.from(rl.line.slice(0, -1));
          edited.pop();
          rl.line = edited.join("");
          rl.cursor = rl.line.length;
        }
        screen.reposition();
        for (const handler of state.keys) {
          if (state.closed) break;
          const result = handler(event ?? { name: text, sequence: text }, rl);
          if (result?.then) Promise.resolve(result).catch(fail);
        }
      } catch (error) {
        fail(error);
      } finally {
        busy = false;
      }
      flush();
    }

    if (signal?.aborted) {
      reject(new AbortPromptError({ cause: signal.reason }));
      state.closed = true;
      return promise;
    }
    if (input.destroyed || input.readableEnded) {
      reject(new ExitPromptError("Prompt input is closed"));
      state.closed = true;
      return promise;
    }
    try {
      input.on("error", fail);
      output.on("error", fail);
      gate = new MuteStream();
      gate.mute();
      gate.pipe(output, {
        end: output !== process.stdout && output !== process.stderr,
      });
      rl = readline.createInterface({
        input,
        output: gate,
        terminal: true,
        historySize: 0,
        prompt: "",
      });
      screen = new Screen(rl);
      rl.on("error", fail);
      rl.once("SIGINT", interrupt);
      rl.once("close", disconnected);
      // Readline must process each keystroke before the view reads rl.line.
      input.on("keypress", key);
      output.on("resize", resize);
      unregister = onExit((code, signal) =>
        fail(
          new ExitPromptError(
            "Process exited during prompt: " + (signal ?? code),
          ),
        ),
      );
      signal?.addEventListener("abort", abort, { once: true });
      flush();
    } catch (error) {
      fail(error);
    }
    return promise;
  };
}

const isTabKey = (key) => key.name === "tab";
const isEnterKey = (key) => key.name === "return" || key.name === "enter";
module.exports = {
  createPrompt,
  makeTheme,
  Separator,
  ...hooks,
  isEnterKey,
  isTabKey,
  AbortPromptError,
  CancelPromptError,
  ExitPromptError,
  ValidationError,
};
