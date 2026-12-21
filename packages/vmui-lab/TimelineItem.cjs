"use strict";
const api = require("./feed.cjs");
module.exports = {
  __esModule: true,
  default: api.TimelineItem,
  timelineItemClasses: api.timelineItemClasses,
  getTimelineItemUtilityClass: api.getTimelineItemUtilityClass,
};
