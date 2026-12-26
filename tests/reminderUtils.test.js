const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MIN_REMINDER_DURATION,
  MAX_REMINDER_DURATION,
  parseReminderDuration,
} = require("../src/utils/reminderUtils");

test("parses valid reminder durations", () => {
  assert.equal(parseReminderDuration("10m"), 10 * 60 * 1000);
  assert.equal(parseReminderDuration("2h"), 2 * 60 * 60 * 1000);
  assert.equal(parseReminderDuration("1d"), 24 * 60 * 60 * 1000);
  assert.equal(parseReminderDuration("5s"), MIN_REMINDER_DURATION);
});

test("rejects invalid, too-short, and too-long reminder durations", () => {
  assert.equal(parseReminderDuration("not a time"), null);
  assert.equal(parseReminderDuration(""), null);
  assert.equal(parseReminderDuration(null), null);
  assert.equal(parseReminderDuration("1s"), null);
  assert.equal(parseReminderDuration("31d"), null);
  assert.equal(parseReminderDuration("30d"), MAX_REMINDER_DURATION);
});
