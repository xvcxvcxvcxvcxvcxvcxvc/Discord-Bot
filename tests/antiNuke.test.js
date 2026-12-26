const test = require("node:test");
const assert = require("node:assert/strict");
const { recordActivity } = require("../src/utils/antiNuke");

test("Anti-Nuke counts actions inside the configured window", () => {
  const activity = new Map();
  const first = recordActivity(activity, "guild:user", 1000, 10000);
  const second = recordActivity(activity, "guild:user", 4000, 10000);

  assert.equal(first.count, 2);
  assert.equal(second.count, 2);
  assert.equal(activity.get("guild:user").count, 2);
});

test("Anti-Nuke starts a fresh count after the window expires", () => {
  const activity = new Map();
  recordActivity(activity, "guild:user", 1000, 5000);
  const next = recordActivity(activity, "guild:user", 7000, 5000);

  assert.equal(next.count, 1);
  assert.equal(next.startedAt, 7000);
});

test("Anti-Nuke keeps separate counters for different executors", () => {
  const activity = new Map();
  recordActivity(activity, "guild:user-a", 1000, 10000);
  const other = recordActivity(activity, "guild:user-b", 1500, 10000);

  assert.equal(other.count, 1);
  assert.equal(activity.get("guild:user-a").count, 1);
});

test("Anti-Nuke removes stale executor entries to bound memory use", () => {
  const activity = new Map();
  recordActivity(activity, "old:user", 1000, 5000);
  recordActivity(activity, "active:user", 12000, 5000);

  assert.equal(activity.has("old:user"), false);
  assert.equal(activity.has("active:user"), true);
});
