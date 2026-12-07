'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const weekday = '(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)';
const imf = new RegExp('^'+weekday+', ([0-9]{2}) ([a-z]{3}) ([0-9]{4}) ([0-9]{2}):([0-9]{2}):([0-9]{2}) GMT$', 'i');
const old = /^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), ([0-9]{2})-([a-z]{3})-([0-9]{2}) ([0-9]{2}):([0-9]{2}):([0-9]{2}) GMT$/i;
const asc = new RegExp('^'+weekday+' ([a-z]{3}) ([ 0-9][0-9]) ([0-9]{2}):([0-9]{2}):([0-9]{2}) ([0-9]{4})$', 'i');
// Decimal fields preserve chronological order, including second 60. Like the
// current API, this checks field ranges, not calendar-day/weekday consistency.
let firstText, firstValue, secondText, secondValue;
module.exports = function httpDate(value) {
  // Two immutable four-digit dates cover a repeated request/response pair.
  // Obsolete two-digit dates depend on the clock and never enter this cache.
  if (value !== undefined && value === firstText) return firstValue;
  if (value !== undefined && value === secondText) return secondValue;
  if (typeof value !== 'string' || value.endsWith('\n') || value.endsWith('\r')) return NaN;
  let match, day, month, year, hour, minute, second, short = false;
  if (value.length === 29 && (match = imf.exec(value))) {
    [,day,month,year,hour,minute,second] = match;
  } else if (value.length === 24 && (match = asc.exec(value))) {
    [,month,day,hour,minute,second,year] = match;
  } else if (value.length >= 30 && value.length <= 33 && (match = old.exec(value))) {
    [,day,month,year,hour,minute,second] = match; short = true;
  } else return NaN;
  month = months.indexOf(month.toLowerCase()) + 1;
  day = Number(day); year = Number(year); hour = Number(hour); minute = Number(minute); second = Number(second);
  if (!month || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 60) return NaN;
  const withinYear = month * 1e8 + day * 1e6 + hour * 1e4 + minute * 100 + second;
  if (short) {
    const now = new Date(), cutoff = now.getUTCFullYear() + 50;
    year += Math.floor((cutoff - year) / 100) * 100;
    const boundary = (now.getUTCMonth()+1)*1e8 + now.getUTCDate()*1e6 + now.getUTCHours()*1e4 + now.getUTCMinutes()*100 + now.getUTCSeconds();
    if (year === cutoff && withinYear > boundary) year -= 100;
  }
  const result = year < 1900 ? NaN : year * 1e10 + withinYear;
  if (!short) {
    secondText = firstText; secondValue = firstValue;
    firstText = value; firstValue = result;
  }
  return result;
};
