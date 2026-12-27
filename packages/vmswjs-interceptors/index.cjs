"use strict";
// Match encoded path components before route parameters are decoded. Fragments
// and search parameters stay on the original URL for the resolver.
function getCleanUrl(url, absolute = true) {
  return absolute ? url.origin + url.pathname : url.pathname;
}
module.exports = { getCleanUrl };
