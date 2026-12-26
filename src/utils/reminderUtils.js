const ms = require("ms");

const MIN_REMINDER_DURATION = 5_000;
const MAX_REMINDER_DURATION = 30 * 24 * 60 * 60 * 1000;

function parseReminderDuration(input) {
  if (typeof input !== "string" || !input.trim()) return null;
  const duration = ms(input.trim());
  if (!Number.isFinite(duration)) return null;
  if (duration < MIN_REMINDER_DURATION || duration > MAX_REMINDER_DURATION) return null;
  return duration;
}

module.exports = {
  MIN_REMINDER_DURATION,
  MAX_REMINDER_DURATION,
  parseReminderDuration,
};
