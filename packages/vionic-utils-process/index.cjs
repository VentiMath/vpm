"use strict";
const host = require("node:process");
const { delimiter } = require("node:path");
const windowsEnvironment =
  host.platform === "win32"
    ? require("vionic-utils-object").createCaseInsensitiveObject
    : null;

function createProcessEnv(...sources) {
  if (windowsEnvironment)
    return Object.assign(windowsEnvironment(), ...sources);
  // Capacitor supplies the parent variables and one PATH override. Spread
  // creates own data properties even for a variable named __proto__.
  if (sources.length <= 2) return { ...sources[0], ...sources[1] };
  // Merge longer lists in linear work without invoking inherited setters.
  return { ...Object.assign(Object.create(null), ...sources) };
}

function getPathParts(value = host.env.PATH ?? "") {
  return value.split(delimiter);
}

module.exports = { createProcessEnv, getPathParts };
