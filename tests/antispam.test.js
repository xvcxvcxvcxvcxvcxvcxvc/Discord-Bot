const test = require("node:test");
const assert = require("node:assert/strict");
const { recordSpamMessage } = require("../src/handlers/security/antispam");

test("tracks burst activity independently per guild and user", () => {
  const map = new Map();
  const a1 = recordSpamMessage(map, "guild-a:user-1", 1000);
  const a2 = recordSpamMessage(map, "guild-a:user-1", 2000);
  const b1 = recordSpamMessage(map, "guild-b:user-1", 2000);

  assert.equal(a1.count, 1);
  assert.equal(a2.count, 2);
  assert.equal(b1.count, 1);

  for (const item of map.values()) clearTimeout(item.timer);
});

test("resets the burst count after the configured gap", () => {
  const map = new Map();
  recordSpamMessage(map, "guild:user", 1000);
  const next = recordSpamMessage(map, "guild:user", 5000);
  assert.equal(next.count, 1);
  clearTimeout(next.timer);
});
