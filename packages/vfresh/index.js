'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const {matches, field, validTag} = require('./tags.cjs');
const date = require('./dates.cjs');
function matchResponse(value, res, strong) {
  if (value === '*') return true;
  if (!value) return false;
  return matches(value, field(res.getHeader('etag'), false), strong);
}
function fresh(headers, res) {
  const condition = field(headers['if-none-match'], true);
  if (condition !== undefined) return matchResponse(condition, res, false);
  const since = field(headers['if-modified-since'], false);
  return since !== undefined && date(field(res.getHeader('last-modified'), false)) <= date(since);
}
function preconditionFailed(headers, res) {
  const condition = field(headers['if-match'], true);
  if (condition !== undefined) return !matchResponse(condition, res, true);
  const since = field(headers['if-unmodified-since'], false);
  return since !== undefined && date(field(res.getHeader('last-modified'), false)) > date(since);
}
function allowsRange(headers, res, options) {
  const raw = headers['if-range'];
  if (raw == null) return true;
  const condition = field(raw, false);
  if (condition === undefined) return false;
  if (condition.startsWith('"')) return validTag(condition) && condition === field(res.getHeader('etag'), false);
  if (!options?.lastModifiedIsStrong) return false;
  return date(condition) === date(field(res.getHeader('last-modified'), false));
}
module.exports = {fresh, preconditionFailed, allowsRange};
