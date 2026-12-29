"use strict";
let tables;
function targetDay(year, asOf) {
  if (year !== undefined) {
    if (asOf !== undefined)
      throw new TypeError("Choose a Baseline year or an availability date");
    if (
      (typeof year !== "number" && typeof year !== "string") ||
      !/^\d{4}$/.test(year)
    )
      throw new RangeError("Expected a four-digit Baseline year");
    return Number(year) * 10000 + 1231;
  }
  const instant = asOf ?? Date.now();
  const date = new Date(instant);
  if (
    !Number.isFinite(date.getTime()) ||
    (typeof instant === "string" &&
      date.toISOString().slice(0, 10) !== instant) ||
    (typeof instant !== "string" && typeof instant !== "number")
  )
    throw new RangeError("Expected YYYY-MM-DD or a timestamp in milliseconds");
  // Widely Available trails the timeline by 30 months. Compare calendar
  // keys directly, so March 31 cannot roll into October when moving back
  // to September, and a UTC midnight never slips into the previous day.
  const month = date.getUTCMonth() + 6;
  return (
    (date.getUTCFullYear() - 3 + Math.floor(month / 12)) * 10000 +
    ((month % 12) + 1) * 100 +
    date.getUTCDate()
  );
}

function minimum([browser, engine, changes], day) {
  let left = 0,
    right = changes.length;
  while (left < right) {
    const middle = (left + right) >>> 1;
    if (changes[middle][0] <= day) left = middle + 1;
    else right = middle;
  }
  if (!left) return { browser, version: "0", release_date: "" };
  const [, version, release_date, engine_version] = changes[left - 1];
  return engine
    ? { browser, version, release_date, engine_version, engine }
    : { browser, version, release_date };
}

function getCompatibleVersions(options = {}) {
  if (options.listAllCompatibleVersions)
    throw new RangeError("Only minimum versions are available");
  const day = targetDay(options.targetYear, options.widelyAvailableOnDate);
  tables ??= require("./timeline.json");
  const result = [];
  for (const row of tables) {
    if (row[1] && !options.includeDownstreamBrowsers) continue;
    if (row[0] === "kai_os" && !options.includeKaiOS) continue;
    result.push(minimum(row, day));
  }
  return result;
}
exports.getCompatibleVersions = getCompatibleVersions;
