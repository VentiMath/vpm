"use strict";

const valid = (value) =>
  value instanceof Date && Number.isFinite(value.getTime());
const midnight = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());
const sameDay = (a, b) =>
  valid(a) &&
  valid(b) &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();
const same = (a, b) => a === b || (valid(a) && valid(b) && +a === +b);
const plusDays = (date, n) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const daysIn = (year, month) => new Date(year, month + 1, 0).getDate();
function shift(date, months) {
  const y = date.getFullYear(),
    m = date.getMonth() + months;
  return new Date(y, m, Math.min(date.getDate(), daysIn(y, m)));
}
function bounds(props, now) {
  let first = valid(props.minDate)
    ? midnight(props.minDate)
    : new Date(1900, 0, 1);
  const last = valid(props.maxDate)
    ? midnight(props.maxDate)
    : new Date(2099, 11, 31);
  if (props.disablePast && first < midnight(now)) first = midnight(now);
  return { first, last, now: props.disablePast ? now : null };
}
function error(date, range) {
  if (date === null) return null;
  if (!valid(date)) return "invalidDate";
  if (range.now && date < range.now) return "disablePast";
  const day = midnight(date);
  if (day < range.first) return "minDate";
  if (day > range.last) return "maxDate";
  return null;
}
function clamp(day, range) {
  return day < range.first ? range.first : day > range.last ? range.last : day;
}

// Date constructors normalize skipped wall times and choose the first occurrence
// in a repeated hour. Validate the fields and prefer the source offset if possible.
function wall(day, ref, hour = ref.getHours(), minute = ref.getMinutes()) {
  const date = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hour,
    minute,
    ref.getSeconds(),
    ref.getMilliseconds(),
  );
  const matches = (d) =>
    sameDay(d, day) && d.getHours() === hour && d.getMinutes() === minute;
  if (!matches(date)) return new Date(NaN);
  const delta = ref.getTimezoneOffset() - date.getTimezoneOffset();
  if (delta) {
    const other = new Date(+date + delta * 60000);
    if (matches(other)) return other;
  }
  return date;
}
function selectDay(day, previous, range) {
  const result = valid(previous) ? wall(day, previous) : midnight(day);
  if (range.now && sameDay(day, range.now) && result < range.now)
    return new Date(range.now);
  return result;
}
function parseField(text, ref) {
  const match =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s*([ap])m$/i.exec(
      text.trim(),
    );
  if (!match) return new Date(NaN);
  const [, month, day, year, hour, minute, period] = match;
  const d = new Date(+year, +month - 1, +day);
  if (
    d.getMonth() !== month - 1 ||
    d.getDate() !== +day ||
    d.getFullYear() !== +year ||
    hour < 1 ||
    hour > 12 ||
    minute > 59
  )
    return new Date(NaN);
  return wall(
    d,
    valid(ref) ? ref : d,
    (hour % 12) + (period.toLowerCase() === "p" ? 12 : 0),
    +minute,
  );
}
module.exports = {
  valid,
  midnight,
  sameDay,
  same,
  plusDays,
  daysIn,
  shift,
  bounds,
  error,
  clamp,
  wall,
  selectDay,
  parseField,
};
