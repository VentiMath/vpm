"use strict";
const codes = {
  '"': "&quot;",
  "<": "&lt;",
  ">": "&gt;",
  "&": "&amp;",
  "\xa0": "&nbsp;",
};
function escapeAttribute(s) {
  return s.replace(/[<>&"\xa0]/g, (c) => codes[c]);
}
function escapeText(s) {
  return s.replace(/[<>&\xa0]/g, (c) => codes[c]);
}
module.exports = { escapeAttribute, escapeText };
