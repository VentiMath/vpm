import plugins = require("vbabel-compat-data/plugins");
import data = require("vbabel-compat-data/native-modules");
const chromium: string = plugins["transform-classes"].chrome;
const safari: string = data["es6.module"].safari;
// @ts-expect-error version strings include minor components
const numeric: number = data["es6.module"].node;
