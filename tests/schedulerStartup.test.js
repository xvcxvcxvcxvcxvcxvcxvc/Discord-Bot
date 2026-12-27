const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  shouldRunReminderScheduler,
} = require("../src/utils/reminderScheduler");
const {
  shouldRunTempBanScheduler,
} = require("../src/utils/tempBanScheduler");

test("background schedulers run in an unsharded deployment", () => {
  assert.equal(shouldRunReminderScheduler({}), true);
  assert.equal(shouldRunTempBanScheduler({}), true);
});

test("only shard zero runs cluster-wide reminder and temporary-ban schedulers", () => {
  for (const shardId of [1, 2, 3]) {
    const client = { shard: { ids: [shardId] } };
    assert.equal(shouldRunReminderScheduler(client), false);
    assert.equal(shouldRunTempBanScheduler(client), false);
  }

  const primary = { shard: { ids: [0] } };
  assert.equal(shouldRunReminderScheduler(primary), true);
  assert.equal(shouldRunTempBanScheduler(primary), true);
});

test("the ready lifecycle starts both persistent background schedulers", () => {
  const readySource = fs.readFileSync(
    path.join(__dirname, "../src/events/client/clientReady.js"),
    "utf8",
  );

  assert.match(readySource, /reminderScheduler.*startReminderScheduler/);
  assert.match(readySource, /tempBanScheduler.*startTempBanScheduler/);
});
