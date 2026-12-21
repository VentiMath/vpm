"use strict";
const api = require("./feed.cjs");
module.exports = {
  __esModule: true,
  default: api.TimelineDot,
  timelineDotClasses: api.timelineDotClasses,
  getTimelineDotUtilityClass: api.getTimelineDotUtilityClass,
};
