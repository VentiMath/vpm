"use strict";
const { spawn } = require("node:child_process");
const host = require("node:process");
const path = require("node:path");

// macOS applications are bundles. On Linux and Windows the Android
// Studio preference already names the executable.
function invocation(target, app, wait) {
  const item = target.startsWith("-") ? path.resolve(target) : target;
  if (host.platform === "darwin") {
    const args = [];
    if (wait) args.push("-W");
    if (app) args.push("-a", app);
    args.push(item);
    return ["open", args];
  }
  if (app) return [app, [item]];
  if (host.platform === "win32") {
    const directory = host.env.SystemRoot || "C:\\Windows";
    return [path.win32.join(directory, "explorer.exe"), [item]];
  }
  // Keep Linux projects on Linux. Only route web URLs to the Windows
  // browser on a WSL host with Windows interoperability enabled.
  if (
    host.platform === "linux" &&
    /^https?:\/\//i.test(item) &&
    require("vis-wsl") === true
  )
    return ["explorer.exe", [item]];
  return ["xdg-open", [item]];
}

function valid(value) {
  return typeof value === "string" && value.length > 0 && !value.includes("\0");
}
function open(target, options = {}) {
  return new Promise((resolve, reject) => {
    if (!valid(target)) throw new TypeError("Expected a nonempty path or URL");
    const { app, wait = false } = options;
    if (typeof wait !== "boolean")
      throw new TypeError("Expected a boolean wait option");
    const name = app?.name;
    if (app !== undefined && (!valid(name) || app.arguments !== undefined))
      throw new TypeError(
        "Expected one application name without extra arguments",
      );
    const [command, args] = invocation(target, name, wait);
    const child = spawn(command, args, {
      shell: false,
      stdio: "ignore",
      detached: !wait,
    });
    // A returned ChildProcess can still report ENOENT on the next turn.
    // Only detach after spawn. Never leave a failed launch unobserved.
    const event = wait ? "close" : "spawn";
    function cleanup() {
      child.off(event, started);
      child.off("error", error);
    }
    function error(cause) {
      cleanup();
      reject(cause);
    }
    function started(code, signal) {
      cleanup();
      if (wait && (signal || code !== 0)) {
        reject(
          Object.assign(
            new Error(
              "Application exited with " + (signal || "status " + code),
            ),
            { exitCode: code, signal },
          ),
        );
        return;
      }
      if (!wait) child.unref();
      resolve(child);
    }
    child.on("error", error);
    child.on(event, started);
  });
}
module.exports = open;
