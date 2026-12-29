import data = require("vcaniuse-lite/dist/unpacker/agents");
import readFeature = require("vcaniuse-lite/dist/unpacker/feature");
import readRegion = require("vcaniuse-lite/dist/unpacker/region");
const version: string | null = data.agents.safari.versions[1];
const country: number | null = readRegion.default("packed").ie["11"];
const title: string = readFeature({ A: "pack", B: 1, C: "test" }).title;
// @ts-expect-error A preview entry may have no release date.
const date: number = data.agents.chrome.release_date["161"];
