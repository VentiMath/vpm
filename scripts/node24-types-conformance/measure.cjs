"use strict";
const measure = require("../build-types-conformance/measure.cjs");
const { fixture } = require("./fixture.cjs");
measure("vundici-types", fixture, __dirname);
